// Game room: one Durable Object per room code.
// It is the single source of truth for a quiz: players, phases, timers, answers and every point scored.
// Phases advance automatically on timers (DO alarms) or as soon as everyone has answered.
//
// Flow: lobby -> for every round: intro -> (question -> reveal) x N -> results -> ... -> final.
// Correct answers never leave the server before the reveal. All scoring happens here.
import { DurableObject } from "cloudflare:workers";
import type { GameContent, Question } from "./content";
import type { Format, Settings } from "./seed";
import type { Env } from "./worker";
import { AVATARS, AVATAR_IDS } from "./avatars";
import { BUILD } from "./build";
import { DIFFICULTY_MODES, planRounds, type DifficultyMode, type RoundTemplate } from "./rounds";

type Phase = "lobby" | "intro" | "question" | "reveal" | "results" | "final";
type ScoringMode = "classic" | "chill" | "flat";
const SCORING_MODES: ScoringMode[] = ["classic", "chill", "flat"];
const DIFF_KEYS = ["easy", "medium", "hard", "expert"] as const;

interface Player {
  id: string; name: string; token: string; connected: boolean; joinedAt: number; color: number; avatar: string;
  score: number; streak: number; bestStreak: number; correct: number; answered: number; speedTotal: number;
  roundScores: number[]; catCorrect: Record<string, number>;
}

interface Result { v: number | null; correct: boolean; pts: number; base: number; speed: number; streak: number; rank?: number; dist?: number }

interface Turn {
  qid: number; category: string; format: Format; difficulty: number; prompt: string; options: string[]; answer: number;
  clues: string[]; fact: string; unit: string; media: string; explain: string; art: string;
  startedAt: number; endsAt: number; clueAt: number[];
  answers: Record<string, { v: number; at: number }>;
  results?: Record<string, Result>;
}

interface RoundState {
  index: number; tpl: RoundTemplate; turns: Turn[]; current: number; gained: Record<string, number>;
}

export interface Options { rounds: number; perRound: number; difficulty: DifficultyMode; timer: number; scoring: ScoringMode; categoryIds: number[] }

interface RoomState {
  build?: string; code: string; createdAt: number; lastActivity: number;
  phase: Phase; phaseEndsAt: number | null; hostId: string | null; players: Record<string, Player>;
  parked?: Record<string, Player>; // left the lobby before the first game; kept so a reload gets the same seat back
  options: Options; plan: RoundTemplate[]; roundIndex: number; round: RoundState | null;
  settings: Settings | null; content: GameContent | null; usedIds: number[]; gameNo: number;
}

const IDLE_TTL_MS = 3 * 60 * 60 * 1000; // rooms vanish 3 hours after the last activity
const PLAYER_COLORS = 8;
const GRACE_MS = 400; // late taps that left the phone before the buzzer still count
const TIMER_CHOICES = [0, 10, 15, 20, 30, 45];

function clean(v: unknown, max: number): string {
  return String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
export function rid(n = 8): string {
  const abc = "abcdefghijkmnpqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => abc[x % abc.length]).join("");
}
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

function defaultOptions(settings?: Settings): Options {
  return { rounds: settings?.game.rounds ?? 5, perRound: settings?.game.questionsPerRound ?? 5, difficulty: "auto", timer: 0, scoring: "classic", categoryIds: [] };
}

function freshStats(p: Player) {
  p.score = 0; p.streak = 0; p.bestStreak = 0; p.correct = 0; p.answered = 0; p.speedTotal = 0; p.roundScores = []; p.catCorrect = {};
}

export class Room extends DurableObject<Env> {
  state: RoomState | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.state = (await ctx.storage.get<RoomState>("state")) ?? null;
      const s = this.state;
      if (s && s.build !== BUILD) {
        // Room from an older version: keep the code and the players, drop any game in progress.
        s.build = BUILD;
        s.phase = "lobby"; s.phaseEndsAt = null; s.round = null; s.roundIndex = -1; s.settings = null; s.content = null; s.plan = [];
        s.options = { ...defaultOptions(), ...(s.options ?? {}) };
        const ids = AVATARS.map((a) => a.id);
        for (const p of Object.values(s.players ?? {})) { if (!p.avatar || !AVATAR_IDS.has(p.avatar)) p.avatar = shuffle(ids)[0]; freshStats(p); }
        await ctx.storage.put("state", s);
      }
    });
  }

  async save() {
    if (!this.state) return;
    await this.ctx.storage.put("state", this.state);
    await this.schedule();
  }

  // Next wake-up: end of the phase, the next Who-Am-I clue, or the idle timeout.
  async schedule() {
    const s = this.state;
    if (!s) return;
    const now = Date.now();
    let at = s.lastActivity + IDLE_TTL_MS;
    if (s.phaseEndsAt) at = Math.min(at, s.phaseEndsAt);
    const turn = s.phase === "question" ? s.round?.turns[s.round.current] : null;
    const nextClue = turn?.clueAt.find((t) => t > now + 50);
    if (nextClue) at = Math.min(at, nextClue);
    await this.ctx.storage.setAlarm(at);
  }

  // ---- RPC from the worker ---------------------------------------------------
  async create(code: string): Promise<boolean> {
    if (this.state && Date.now() - this.state.lastActivity < IDLE_TTL_MS) return false;
    const now = Date.now();
    const settings = await this.contentStub().publicSettings();
    this.state = {
      build: BUILD, code, createdAt: now, lastActivity: now, phase: "lobby", phaseEndsAt: null, hostId: null, players: {},
      options: defaultOptions(settings), plan: [], roundIndex: -1, round: null, settings: null, content: null, usedIds: [], gameNo: 0,
    };
    await this.save();
    return true;
  }

  async exists(): Promise<boolean> {
    return !!this.state && Date.now() - this.state.lastActivity < IDLE_TTL_MS;
  }

  async fetch(req: Request): Promise<Response> {
    if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected websocket", { status: 426 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ pid: null });
    if (!(await this.exists())) {
      server.send(JSON.stringify({ t: "error", code: "no_room", message: "This room doesn't exist (anymore)." }));
      server.close(4404, "no room");
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  // ---- WebSocket handlers (hibernation API) ---------------------------------
  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    try { await this.handleMessage(ws, raw); }
    catch (e: any) { console.error("room message failed", this.state?.code, e?.stack || e); try { this.sendError(ws, "server", "Something glitched. Try again."); } catch {} }
  }

  async handleMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (!this.state) return;
    let msg: any;
    try { msg = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw)); } catch { return; }
    const att = (ws.deserializeAttachment() ?? {}) as { pid: string | null };
    const s = this.state;

    if (msg.t === "ping") { ws.send(JSON.stringify({ t: "pong", serverNow: Date.now() })); return; }
    s.lastActivity = Date.now();
    if (msg.t === "join") return this.onJoin(ws, msg);
    if (msg.t === "present") return this.onPresent(ws);

    const pid = att.pid;
    if (!pid || !s.players[pid]) { this.sendError(ws, "not_joined", "Join the room first."); return; }
    const isHost = s.hostId === pid;

    switch (msg.t) {
      case "react":
        return this.onReact(pid, msg.e);
      case "start":
        if (!isHost) return this.sendError(ws, "not_host", "Only the host can start.");
        return this.startGame(ws);
      case "avatar":
        if (!AVATAR_IDS.has(msg.id)) return;
        s.players[pid].avatar = msg.id;
        await this.save(); this.broadcast();
        return;
      case "options":
        if (!isHost || (s.phase !== "lobby" && s.phase !== "final")) return;
        s.options = this.cleanOptions(msg.options ?? {});
        await this.save(); this.broadcast();
        return;
      case "answer":
        return this.onAnswer(ws, pid, msg.v);
      case "skip":
        if (!isHost || s.phase === "lobby" || s.phase === "final") return;
        await this.advance();
        return;
      case "again":
        if (!isHost || s.phase !== "final") return;
        s.phase = "lobby"; s.phaseEndsAt = null; s.round = null; s.roundIndex = -1; s.plan = [];
        await this.save(); this.broadcast();
        return;
      case "kick": {
        if (!isHost || msg.pid === pid || !s.players[msg.pid]) return;
        for (const other of this.ctx.getWebSockets()) {
          const a = other.deserializeAttachment() as { pid: string | null };
          if (a?.pid === msg.pid) { other.send(JSON.stringify({ t: "kicked" })); other.close(4000, "kicked"); }
        }
        delete s.players[msg.pid];
        await this.save(); this.broadcast();
        await this.checkAllDone();
        return;
      }
    }
  }

  cleanOptions(o: any): Options {
    const cur = this.state!.options;
    const num = (v: any, min: number, max: number, def: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
    const timer = Number(o.timer);
    return {
      rounds: num(o.rounds ?? cur.rounds, 1, 8, cur.rounds),
      perRound: num(o.perRound ?? cur.perRound, 3, 10, cur.perRound),
      difficulty: DIFFICULTY_MODES.includes(o.difficulty) ? o.difficulty : cur.difficulty,
      timer: TIMER_CHOICES.includes(timer) ? timer : cur.timer,
      scoring: SCORING_MODES.includes(o.scoring) ? o.scoring : cur.scoring,
      categoryIds: Array.isArray(o.categoryIds) ? ([...new Set(o.categoryIds.map(Number).filter(Boolean))] as number[]).slice(0, 50) : cur.categoryIds,
    };
  }

  async webSocketClose(ws: WebSocket) { try { if ((ws.deserializeAttachment() as any)?.screen) { this.broadcast(ws); return; } await this.onDisconnect(ws); } catch (e: any) { console.error("close failed", e?.stack || e); } }
  async webSocketError(ws: WebSocket) { try { await this.onDisconnect(ws); } catch (e: any) { console.error("error handler failed", e?.stack || e); } }

  async onDisconnect(ws: WebSocket) {
    const s = this.state;
    if (!s) return;
    const att = ws.deserializeAttachment() as { pid: string | null } | null;
    const pid = att?.pid;
    if (!pid || !s.players[pid]) return;
    const stillOpen = this.ctx.getWebSockets().some((o) => o !== ws && o.readyState === WebSocket.OPEN && (o.deserializeAttachment() as any)?.pid === pid);
    if (stillOpen) return;
    s.players[pid].connected = false;
    if (s.phase === "lobby" && !s.gameNo) { (s.parked ??= {})[pid] = s.players[pid]; delete s.players[pid]; }
    if (s.hostId === pid) s.hostId = this.connectedIds()[0] ?? s.hostId;
    await this.save();
    this.broadcast();
    await this.checkAllDone();
  }

  async alarm() {
    try { await this.onAlarm(); }
    catch (e: any) {
      console.error("room alarm failed", this.state?.code, e?.stack || e);
      if (this.state?.phaseEndsAt) { this.state.phaseEndsAt = Date.now() + 3000; await this.save(); }
    }
  }

  async onAlarm() {
    const s = this.state;
    if (!s) return;
    const now = Date.now();
    if (now - s.lastActivity >= IDLE_TTL_MS) {
      for (const ws of this.ctx.getWebSockets()) ws.close(4410, "expired");
      await this.ctx.storage.deleteAll();
      this.state = null;
      return;
    }
    if (s.phaseEndsAt && now >= s.phaseEndsAt - 250) await this.advance();
    else { this.broadcast(); await this.schedule(); } // a Who-Am-I clue is due
  }

  // ---- Actions ---------------------------------------------------------------
  async onJoin(ws: WebSocket, msg: any) {
    const s = this.state!;
    let player = msg.pid && s.players[msg.pid];
    // Back in the lobby after a reload, a wrong tap or an app switch: same name, avatar and seat as before.
    const back = msg.pid ? s.parked?.[msg.pid] : undefined;
    if (back) delete s.parked![msg.pid];
    const clash = (o: Player) => (["avatar", "color", "seat"] as const).some((k) => (back as any)?.[k] !== undefined && (o as any)[k] === (back as any)[k]);
    if (!player && back && back.token === msg.token && s.phase === "lobby" && !Object.values(s.players).some(clash)) player = s.players[back.id] = back;
    if (player && player.token === msg.token) {
      player.connected = true;
    } else {
      const max = s.settings?.game.maxPlayers ?? (await this.contentStub().publicSettings()).game.maxPlayers;
      if (Object.keys(s.players).length >= max) return this.sendError(ws, "full", "This room is full.");
      let name = clean(msg.name, 16) || "Player";
      const taken = new Set(Object.values(s.players).map((p) => p.name.toLowerCase()));
      let n = 2;
      const base = name;
      while (taken.has(name.toLowerCase())) name = `${base.slice(0, 14)}${n++}`;
      const used = new Set(Object.values(s.players).map((p) => p.color));
      let color = 0;
      while (used.has(color) && color < PLAYER_COLORS - 1) color++;
      const takenAv = new Set(Object.values(s.players).map((p) => p.avatar));
      const freeAv = AVATARS.map((a) => a.id).filter((a) => !takenAv.has(a));
      const avatar = shuffle(freeAv.length ? freeAv : AVATARS.map((a) => a.id))[0];
      player = { id: rid(10), name, token: rid(24), connected: true, joinedAt: Date.now(), color, avatar } as Player;
      freshStats(player);
      // Joined mid-game: catch up with zeroes for the rounds already played.
      if (s.round) player.roundScores = Array.from({ length: s.round.index }, () => 0);
      s.players[player.id] = player;
    }
    if (!s.hostId || !s.players[s.hostId] || !s.players[s.hostId].connected) s.hostId = player.id;
    ws.serializeAttachment({ pid: player.id });
    ws.send(JSON.stringify({ t: "welcome", pid: player.id, token: player.token, code: s.code, build: BUILD }));
    await this.save();
    this.broadcast();
  }

  // Live reactions: a phone throws an emoji onto the big screen. Not game state: nothing is saved,
  // only Presentation Mode screens get it. One per player every 400 ms.
  private reactAt = new Map<string, number>();
  onReact(pid: string, e: unknown) {
    const i = Number(e);
    if (!Number.isInteger(i) || i < 0 || i > 5) return;
    const now = Date.now();
    if (now - (this.reactAt.get(pid) ?? 0) < 400) return;
    this.reactAt.set(pid, now);
    const out = JSON.stringify({ t: "react", pid, e: i });
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.readyState !== WebSocket.OPEN || !(ws.deserializeAttachment() as any)?.screen) continue;
      try { ws.send(out); } catch { /* closing */ }
    }
  }

  // Presentation Mode: a big screen (TV, beamer) that watches the room without playing.
  async onPresent(ws: WebSocket) {
    const s = this.state!;
    ws.serializeAttachment({ pid: null, screen: true });
    ws.send(JSON.stringify({ t: "welcome", screen: true, code: s.code, build: BUILD }));
    await this.save();
    this.broadcast();
  }

  async startGame(ws: WebSocket) {
    const s = this.state!;
    if (s.phase !== "lobby" && s.phase !== "final") return;
    const content = await this.contentStub().getGameContent();
    const connected = this.connectedIds();
    if (connected.length < content.settings.game.minPlayers) {
      return this.sendError(ws, "too_few", `You need at least ${content.settings.game.minPlayers} players.`);
    }
    if (!this.pickedCategoryIds(content).length || !content.questions.length) return this.sendError(ws, "no_content", "There are no questions in these categories.");
    for (const p of Object.values(s.players)) {
      if (!p.connected) delete s.players[p.id];
      else freshStats(p);
    }
    s.content = content;
    s.settings = content.settings;
    s.plan = planRounds(s.options.rounds, s.options.difficulty, content.settings.scoring.finalMultiplier);
    s.roundIndex = -1;
    s.gameNo += 1;
    await this.nextRound();
  }

  async onAnswer(ws: WebSocket, pid: string, v: unknown) {
    const s = this.state!;
    const turn = s.phase === "question" ? s.round?.turns[s.round.current] : null;
    if (!turn) return;
    if (Date.now() > turn.endsAt + GRACE_MS) return this.sendError(ws, "late", "Time's up!");
    if (turn.answers[pid]) return this.sendError(ws, "answered", "Your answer is locked in.");
    const n = Number(v);
    if (!Number.isFinite(n)) return this.sendError(ws, "bad_answer", "That's not an answer.");
    if (turn.format === "closest") {
      if (Math.abs(n) > 1e9) return this.sendError(ws, "bad_answer", "That number is a bit much.");
    } else if (!Number.isInteger(n) || n < 0 || n >= turn.options.length) return;
    turn.answers[pid] = { v: n, at: Math.min(Date.now(), turn.endsAt) };
    await this.save();
    this.broadcast();
    await this.checkAllDone();
  }

  // ---- Engine ----------------------------------------------------------------
  connectedIds(): string[] {
    const s = this.state!;
    return Object.values(s.players).filter((p) => p.connected).sort((a, b) => a.joinedAt - b.joinedAt).map((p) => p.id);
  }

  async checkAllDone() {
    const s = this.state!;
    if (s.phase !== "question" || !s.round) return;
    const turn = s.round.turns[s.round.current];
    const online = this.connectedIds();
    if (online.length && online.every((id) => turn.answers[id])) await this.advance();
  }

  setPhase(phase: Phase, seconds: number | null) {
    const s = this.state!;
    s.phase = phase;
    s.phaseEndsAt = seconds ? Date.now() + seconds * 1000 : null;
  }

  pickedCategoryIds(content: GameContent): number[] {
    const active = content.categories.map((c) => c.id);
    const picked = this.state!.options.categoryIds.filter((id) => active.includes(id));
    return picked.length ? picked : active;
  }

  // Picks questions for a round: fitting categories and difficulty first, then relaxes step by step.
  // Keeps formats varied, max one Closest Wins per round, and spreads categories where the round asks for it.
  drawQuestions(n: number, tpl: RoundTemplate): Question[] {
    const s = this.state!;
    const content = s.content!;
    const picked = this.pickedCategoryIds(content);
    const slugOf = new Map(content.categories.map((c) => [c.id, c.slug]));
    const tplCats = tpl.categories ? picked.filter((id) => tpl.categories!.includes(slugOf.get(id) ?? "")) : picked;
    const cats = tplCats.length ? tplCats : picked;
    const used = new Set(s.usedIds);
    const all = content.questions.filter((q) => picked.includes(q.category_id));
    const fits = (q: Question, catList: number[], diffs: number[] | null, allowUsed: boolean) =>
      catList.includes(q.category_id) && (!diffs || diffs.includes(q.difficulty)) && (allowUsed || !used.has(q.id));
    const near = (d: number) => [d - 1, d + 1].filter((x) => x >= 1 && x <= 4);
    const wider = [...new Set(tpl.difficulties.flatMap((d) => [d, ...near(d)]))];
    const tiers: Question[][] = [
      all.filter((q) => fits(q, cats, tpl.difficulties, false)),
      all.filter((q) => fits(q, picked, tpl.difficulties, false)),
      all.filter((q) => fits(q, cats, wider, false)),
      all.filter((q) => fits(q, picked, wider, false)),
      all.filter((q) => fits(q, picked, null, false)),
      all.filter((q) => fits(q, picked, tpl.difficulties, true)),
      all,
    ];
    const chosen: Question[] = [];
    const formatCount: Record<string, number> = {};
    const catCount: Record<number, number> = {};
    const maxPerFormat = Math.max(2, Math.ceil(n / 2));
    for (const tier of tiers) {
      let pool = shuffle(tier.filter((q) => !chosen.includes(q)));
      while (chosen.length < n && pool.length) {
        let best: Question | null = null, bestScore = Infinity;
        for (const q of pool) {
          const fc = formatCount[q.format] ?? 0;
          if (q.format === "closest" && fc >= 1 && pool.some((x) => x.format !== "closest")) continue;
          const score = (fc >= maxPerFormat ? 10 : fc) * 2 + (catCount[q.category_id] ?? 0) * (tpl.spread ? 3 : 1) + rand();
          if (score < bestScore) { bestScore = score; best = q; }
        }
        if (!best) break;
        chosen.push(best);
        formatCount[best.format] = (formatCount[best.format] ?? 0) + 1;
        catCount[best.category_id] = (catCount[best.category_id] ?? 0) + 1;
        pool = pool.filter((q) => q !== best);
      }
      if (chosen.length >= n) break;
    }
    if (chosen.every((q) => used.has(q.id)) && chosen.length) s.usedIds = []; // whole bank played: start over
    s.usedIds.push(...chosen.map((q) => q.id));
    // Easier questions first inside a round.
    return chosen.sort((a, b) => a.difficulty - b.difficulty);
  }

  makeTurn(q: Question): Turn {
    const s = this.state!;
    const category = s.content!.categories.find((c) => c.id === q.category_id)?.name ?? "";
    let options = q.options;
    let answer = q.answer;
    if (q.format === "mc" || q.format === "who" || q.format === "track") {
      const order = shuffle(options.map((_, i) => i));
      options = order.map((i) => q.options[i]);
      answer = order.indexOf(q.answer);
    } else if (q.format === "year") {
      const order = options.map((_, i) => i).sort((a, b) => Number(q.options[a]) - Number(q.options[b]));
      options = order.map((i) => q.options[i]);
      answer = order.indexOf(q.answer);
    }
    return {
      qid: q.id, category, format: q.format, difficulty: q.difficulty, prompt: q.prompt, options, answer,
      clues: q.clues, fact: q.fact, unit: q.unit, media: q.media, explain: q.explain ?? "", art: q.art ?? "", startedAt: 0, endsAt: 0, clueAt: [], answers: {},
    };
  }

  questionSeconds(format: Format): number {
    const t = this.state!.settings!.timers;
    const custom = this.state!.options.timer;
    if (format === "who") return custom ? Math.round(custom * 1.6) : t.whoSeconds;
    if (format === "closest") return custom ? custom + 5 : t.closestSeconds;
    return custom || t.questionSeconds;
  }

  startQuestion() {
    const s = this.state!;
    const turn = s.round!.turns[s.round!.current];
    const secs = this.questionSeconds(turn.format);
    this.setPhase("question", secs);
    turn.startedAt = Date.now();
    turn.endsAt = s.phaseEndsAt!;
    turn.answers = {};
    if (turn.format === "who") {
      // Clues appear one by one over the first 60% of the timer. Early guesses earn a bigger speed bonus.
      const step = turn.clues.length > 1 ? (secs * 1000 * 0.6) / (turn.clues.length - 1) : 0;
      turn.clueAt = turn.clues.map((_, i) => turn.startedAt + Math.round(i * step));
    }
  }

  async nextRound() {
    const s = this.state!;
    s.roundIndex += 1;
    if (s.roundIndex >= s.plan.length) {
      s.round = null;
      this.setPhase("final", null);
      await this.save();
      this.broadcast();
      return;
    }
    const tpl = s.plan[s.roundIndex];
    const questions = this.drawQuestions(s.options.perRound, tpl);
    s.round = { index: s.roundIndex, tpl, turns: questions.map((q) => this.makeTurn(q)), current: 0, gained: {} };
    for (const p of Object.values(s.players)) while (p.roundScores.length <= s.roundIndex) p.roundScores.push(0);
    this.setPhase("intro", s.settings!.timers.introSeconds);
    await this.save();
    this.broadcast();
  }

  async advance() {
    const s = this.state!;
    const r = s.round;
    const t = s.settings?.timers;
    switch (s.phase) {
      case "intro":
        this.startQuestion();
        break;
      case "question":
        this.scoreTurn();
        this.setPhase("reveal", t!.revealSeconds + (r!.turns[r!.current].fact ? 2 : 0));
        break;
      case "reveal":
        if (r!.current + 1 < r!.turns.length) {
          r!.current += 1;
          this.startQuestion();
        } else {
          this.setPhase("results", t!.resultsSeconds);
        }
        break;
      case "results":
        await this.nextRound();
        return;
      default:
        return;
    }
    await this.save();
    this.broadcast();
  }

  // Server-side scoring for one question. All values come from the configurable settings and the host's scoring mode.
  scoreTurn() {
    const s = this.state!;
    const r = s.round!;
    const sc = s.settings!.scoring;
    const mode = s.options.scoring;
    const turn = r.turns[r.current];
    const mult = r.tpl.multiplier;
    const base = mode === "flat" ? sc.flatPoints : sc[DIFF_KEYS[Math.min(3, Math.max(0, turn.difficulty - 1))]];
    const span = Math.max(1, turn.endsAt - turn.startedAt);
    const results: Record<string, Result> = {};

    // Closest wins: rank the guesses by distance (ties share a rank).
    let rankOf: Record<string, number> = {};
    if (turn.format === "closest") {
      const dists = Object.entries(turn.answers).filter(([id]) => s.players[id]).map(([id, a]) => [id, Math.abs(a.v - turn.answer)] as const);
      const distinct = [...new Set(dists.map(([, d]) => d))].sort((a, b) => a - b);
      rankOf = Object.fromEntries(dists.map(([id, d]) => [id, distinct.indexOf(d) + 1]));
    }

    const participants = new Set([...Object.keys(turn.answers), ...this.connectedIds()]);
    for (const id of participants) {
      const p = s.players[id];
      if (!p) continue;
      const a = turn.answers[id];
      const res: Result = { v: a ? a.v : null, correct: false, pts: 0, base: 0, speed: 0, streak: 0 };
      if (a) {
        p.answered += 1;
        if (turn.format === "closest") {
          const rank = rankOf[id];
          res.rank = rank;
          res.dist = Math.abs(a.v - turn.answer);
          res.correct = rank === 1;
          const pct = rank === 1 ? 100 : rank === 2 ? sc.closestSecondPercent : rank === 3 ? sc.closestThirdPercent : 0;
          res.base = Math.round((base * pct) / 100);
        } else {
          res.correct = a.v === turn.answer;
          if (res.correct) {
            res.base = base;
            if (mode === "classic") res.speed = Math.round(sc.speedBonusMax * Math.min(1, Math.max(0, (turn.endsAt - a.at) / span)));
          }
        }
      }
      if (res.correct) {
        p.streak += 1;
        p.bestStreak = Math.max(p.bestStreak, p.streak);
        p.correct += 1;
        p.catCorrect[turn.category] = (p.catCorrect[turn.category] ?? 0) + 1;
        if (mode !== "flat" && sc.streakLength > 0 && p.streak % sc.streakLength === 0) res.streak = sc.streakBonus;
      } else {
        p.streak = 0;
      }
      res.pts = (res.base + res.speed + res.streak) * mult;
      p.score += res.pts;
      p.speedTotal += res.speed * mult;
      p.roundScores[r.index] = (p.roundScores[r.index] ?? 0) + res.pts;
      r.gained[id] = (r.gained[id] ?? 0) + res.pts;
      results[id] = res;
    }
    turn.results = results;
  }

  // ---- Views -----------------------------------------------------------------
  contentStub() {
    return this.env.CONTENT.get(this.env.CONTENT.idFromName("global"));
  }

  sendError(ws: WebSocket, code: string, message: string) {
    ws.send(JSON.stringify({ t: "error", code, message }));
  }

  broadcast(closing?: WebSocket) {
    const sockets = this.ctx.getWebSockets().filter((w) => w !== closing);
    const screens = sockets.filter((w) => w.readyState === WebSocket.OPEN && (w.deserializeAttachment() as any)?.screen).length;
    let screenView: string | null = null;
    for (const ws of sockets) {
      const att = ws.deserializeAttachment() as { pid: string | null; screen?: boolean } | null;
      if (!att?.pid && !att?.screen) continue;
      try {
        if (att.screen) ws.send(screenView ??= JSON.stringify({ ...this.view(null), screen: true, screens }));
        else ws.send(JSON.stringify({ ...this.view(att.pid!), screens }));
      } catch { /* socket closing */ }
    }
  }

  turnStats(turn: Turn) {
    const res = Object.entries(turn.results ?? {});
    const answered = res.filter(([, x]) => x.v !== null);
    const correct = answered.filter(([, x]) => x.correct);
    const picks = turn.format === "closest" ? [] : turn.options.map((_, i) => answered.filter(([, x]) => x.v === i).length);
    let fastest: string | null = null;
    if (turn.format !== "closest") {
      const ok = correct.map(([id]) => [id, turn.answers[id]?.at ?? Infinity] as const).sort((a, b) => a[1] - b[1]);
      fastest = ok[0]?.[0] ?? null;
    }
    return { answered: answered.length, correct: correct.length, total: res.length, picks, fastest };
  }

  // pid null = the Presentation Mode screen: sees what everyone sees, never anyone's answer before the reveal.
  view(pid: string | null) {
    const s = this.state!;
    const r = s.round;
    const turn = r && (s.phase === "question" || s.phase === "reveal") ? r.turns[r.current] : null;
    const now = Date.now();

    const players = Object.values(s.players)
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => ({
        id: p.id, name: p.name, connected: p.connected, color: p.color, avatar: p.avatar,
        score: p.score, streak: p.streak, bestStreak: p.bestStreak, correct: p.correct, answered: p.answered,
        speedTotal: p.speedTotal, roundScores: p.roundScores, catCorrect: p.catCorrect,
        locked: !!turn?.answers[p.id], // only THAT someone answered, never what (until the reveal)
        gained: r?.gained[p.id] ?? 0,
      }));

    const sc = s.settings?.scoring;
    const out: any = {
      t: "state", build: BUILD, serverNow: now, code: s.code, me: pid, hostId: s.hostId,
      phase: s.phase, phaseEndsAt: s.phaseEndsAt, gameNo: s.gameNo, players,
      options: s.options,
      plan: (s.plan.length ? s.plan : planRounds(s.options.rounds, s.options.difficulty, 2)).map((t) => ({ name: t.name, multiplier: t.multiplier })),
      scoring: sc ? { ...sc, mode: s.options.scoring } : null,
    };
    if (r) {
      out.round = {
        index: r.index, name: r.tpl.name, tagline: r.tpl.tagline, multiplier: r.tpl.multiplier, difficulties: r.tpl.difficulties,
        current: r.current, total: r.turns.length,
      };
      if (s.phase === "results") {
        out.round.recap = r.turns.map((t) => ({ prompt: t.prompt, format: t.format, category: t.category, ...this.turnStats(t), answer: t.format === "closest" ? `${t.answer}` : t.options[t.answer] }));
      }
    }
    if (turn) {
      const base = sc ? (s.options.scoring === "flat" ? sc.flatPoints : sc[DIFF_KEYS[turn.difficulty - 1]]) : 0;
      out.turn = {
        number: r!.current + 1, format: turn.format, difficulty: turn.difficulty, category: turn.category,
        prompt: turn.prompt, options: turn.options, unit: turn.unit, media: turn.media, explain: turn.explain ?? "",
        clues: turn.format === "who" ? turn.clues.filter((_, i) => s.phase === "reveal" || (turn.clueAt[i] ?? 0) <= now + 150) : [],
        clueCount: turn.clues.length,
        points: base * r!.tpl.multiplier,
        startedAt: turn.startedAt, endsAt: turn.endsAt,
        mine: pid ? turn.answers[pid]?.v ?? null : null,
      };
      if (s.phase === "reveal") {
        out.turn.answer = turn.answer;
        out.turn.fact = turn.fact;
        out.turn.art = turn.art ?? "";
        out.turn.results = turn.results ?? {};
        out.turn.stats = this.turnStats(turn);
      }
    }
    return out;
  }
}
