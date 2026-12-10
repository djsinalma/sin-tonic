// Plays full SIN & TONIC quizzes against a running server (wrangler dev) and checks the rules and the scoring.
// Usage: node scripts/simulate.mjs [baseUrl] [adminToken] [playerCounts, e.g. 1,3,4]
const BASE = process.argv[2] || "http://127.0.0.1:8787";
const ADMIN = process.argv[3] || "dev-admin";
const COUNTS = (process.argv[4] || "1,3,4").split(",").map(Number);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let restore = null;
const fail = async (m) => { console.error("FAIL:", m); if (restore) await restore(); process.exit(1); };
const assert = async (c, m) => { if (!c) await fail(m); else console.log("ok  ", m); };

const admin = (method, path, body) => fetch(`${BASE}/api/admin/${path}`, { method, headers: { authorization: `Bearer ${ADMIN}`, "content-type": "application/json" }, body: body && JSON.stringify(body) }).then(async (r) => ({ status: r.status, ...(await r.json()) }));
const content = await admin("GET", "content");
const original = content.settings;
await assert(content.categories.length === 8, `seeded ${content.categories.length} categories`);
await assert(content.questions.length >= 180, `seeded ${content.questions.length} questions`);
const formats = new Set(content.questions.map((q) => q.format));
await assert(["mc", "tf", "year", "who", "track", "closest"].every((f) => formats.has(f)), "all six question formats present");
await assert([1, 2, 3, 4].every((d) => content.questions.some((q) => q.difficulty === d)), "all four difficulties present");
await assert((await fetch(`${BASE}/api/admin/content`, { headers: { authorization: "Bearer nope" } })).status === 401, "admin API rejects wrong token");
const cat0 = content.categories[0].id;
const bad = await admin("POST", "questions", { category_id: cat0, format: "mc", difficulty: 2, prompt: "Test?", options: ["A", "A", "B", "C"], answer: 0 });
await assert(bad.status === 400, `admin rejects duplicate options: "${bad.error}"`);
const badYear = await admin("POST", "questions", { category_id: cat0, format: "year", difficulty: 2, prompt: "When?", options: ["1990", "soon", "1992", "1993"], answer: 0 });
await assert(badYear.status === 400, `admin rejects non-year options: "${badYear.error}"`);
const added = await admin("POST", "questions", { category_id: cat0, format: "closest", difficulty: 3, prompt: "How many test questions?", answer: 42, unit: "tests" });
await assert(added.status === 200 && added.answer === 42 && added.options.length === 0, "admin adds a Closest Wins question");
await admin("DELETE", `questions/${added.id}`);
const cats = await fetch(`${BASE}/api/categories`).then((r) => r.json());
await assert(cats.length === 8 && cats.every((c) => c.questions > 15), "public category list with counts");

restore = () => admin("PUT", "settings", original);
const T = { introSeconds: 1, questionSeconds: 3, whoSeconds: 4, closestSeconds: 3, revealSeconds: 1, resultsSeconds: 1 };
await admin("PUT", "settings", { ...original, timers: T });
const sc = original.scoring;
const BASEPTS = [0, sc.easy, sc.medium, sc.hard, sc.expert];

// Finds the stored question behind a turn, to know the right answer without the server telling us early.
function lookup(turn) {
  const same = (a, b) => a.length === b.length && [...a].sort().join("|") === [...b].sort().join("|");
  const q = content.questions.find((x) => x.format === turn.format && x.prompt === turn.prompt && same(x.options, turn.options));
  if (!q) throw new Error("question not found: " + turn.prompt);
  return turn.format === "closest" ? { q, answer: q.answer } : { q, answer: turn.options.indexOf(q.options[q.answer]) };
}

async function game(N, opts) {
  console.log(`\n===== ${N} player(s), ${JSON.stringify(opts)} =====`);
  const { code } = await fetch(`${BASE}/api/rooms`, { method: "POST" }).then((r) => r.json());
  const names = ["Kim", "Lou", "Max", "Rae", "Ida"].slice(0, N);
  const players = names.map((name) => {
    const p = { name, state: null, errors: [], ws: new WebSocket(`${BASE.replace("http", "ws")}/api/rooms/${code}/ws`) };
    p.ready = new Promise((res) => {
      p.ws.onopen = () => p.ws.send(JSON.stringify({ t: "join", name }));
      p.ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === "welcome") { p.pid = m.pid; res(); } if (m.t === "state") p.state = m; if (m.t === "error") p.errors.push(m.code); };
    });
    p.send = (m) => p.ws.send(JSON.stringify(m));
    return p;
  });
  await Promise.all(players.map((p) => p.ready));
  // Presentation Mode: a screen watches the room without becoming a player.
  const tv = { states: [], ws: new WebSocket(`${BASE.replace("http", "ws")}/api/rooms/${code}/ws`) };
  tv.ws.onopen = () => tv.ws.send(JSON.stringify({ t: "present" }));
  tv.ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === "state") tv.states.push(m); };
  await sleep(300);
  const host = players[0];
  await assert(tv.states.at(-1)?.screen && tv.states.at(-1).players.length === N && host.state.screens === 1, "Presentation Mode screen joins as spectator, not as a player");
  if (N > 1) {
    players[1].send({ t: "options", options: { rounds: 1 } });
    await sleep(150);
    await assert(host.state.options.rounds !== 1 || opts.rounds === 1, "only the host can change the setup");
  }
  host.send({ t: "options", options: { ...opts, rounds: 99, perRound: opts.perRound } });
  await sleep(150);
  await assert(host.state.options.rounds === 8, "rounds are clamped to 8");
  host.send({ t: "options", options: opts });
  await sleep(150);
  await assert(host.state.options.rounds === opts.rounds && host.state.plan.length === opts.rounds, `plan has ${host.state.plan.length} rounds: ${host.state.plan.map((r) => r.name).join(" / ")}`);
  host.send({ t: "start" });
  const wait = async (pred, what) => { for (let i = 0; i < 800; i++) { if (host.state && pred(host.state)) return; await sleep(25); } throw new Error("timeout " + what + " now " + host.state?.phase); };
  const expected = Object.fromEntries(players.map((p) => [p.pid, 0]));
  const streak = Object.fromEntries(players.map((p) => [p.pid, 0]));
  const seen = new Set();
  const picked = new Set(opts.categoryIds || []);
  const catNames = new Set(content.categories.filter((c) => !picked.size || picked.has(c.id)).map((c) => c.name));

  for (let r = 0; r < opts.rounds; r++) {
    await wait((s) => s.phase === "intro" && s.round?.index === r, `intro R${r + 1}`);
    const round = host.state.round;
    const mult = round.multiplier;
    const last = r === opts.rounds - 1;
    await assert(!last || opts.rounds === 1 || (round.name === "The Final Drop" && mult === sc.finalMultiplier), `R${r + 1} "${round.name}" x${mult}`);
    for (let i = 0; i < opts.perRound; i++) {
      await wait((s) => s.phase === "question" && s.turn?.number === i + 1 && s.round.index === r, `question R${r + 1}.${i + 1}`);
      const turn = host.state.turn;
      const { q, answer } = lookup(turn);
      const tag = `R${r + 1}.${i + 1} [${turn.format}/${turn.difficulty}]`;
      if (turn.answer !== undefined || turn.results) await fail(`${tag}: answer leaked before the reveal`);
      if (seen.has(q.id)) await fail(`${tag}: question repeated`);
      seen.add(q.id);
      if (!catNames.has(turn.category)) await fail(`${tag}: question from a category that wasn't picked (${turn.category})`);
      if (opts.difficulty === "easy" && turn.difficulty !== 1) await fail(`${tag}: difficulty override ignored`);
      if (turn.format === "who") await assert(turn.clues.length === 1 && turn.clueCount >= 2, `${tag}: Who Am I starts with one clue of ${turn.clueCount}`);
      if (turn.format === "year") await assert(turn.options.every((o, k) => k === 0 || Number(o) > Number(turn.options[k - 1])), `${tag}: years shown in order`);

      // Plan: P0 right (fast), P1 wrong / off by 5, P2 silent (timer), P3 right but late / off by 50.
      const plans = players.map((p, k) => {
        if (turn.format === "closest") return k === 0 ? answer : k === 1 ? answer + 5 : k === 2 ? null : answer - 50;
        if (k === 0 || k === 3) return answer;
        if (k === 1) return (answer + 1) % turn.options.length;
        return null;
      });
      const t0 = Date.now();
      players[0].send({ t: "answer", v: plans[0] });
      await sleep(120);
      players[0].send({ t: "answer", v: plans[0] === 0 ? 1 : 0 });
      await sleep(60);
      if (N > 1) await assert(players[0].errors.includes("answered"), `${tag}: answers lock in`);
      players[0].errors.length = 0;
      if (N > 1) await assert(players[1].state.players.find((x) => x.id === players[0].pid).locked && players[1].state.turn.mine === null, `${tag}: others see that P0 answered, not what`);
      if (plans[1] !== undefined && plans[1] !== null) players[1].send({ t: "answer", v: plans[1] });
      if (N > 3) { await sleep(900); players[3].send({ t: "answer", v: plans[3] }); }
      await wait((s) => s.phase === "reveal" && s.turn?.number === i + 1, `reveal ${tag}`);
      const st = host.state.turn;
      await assert(st.answer === answer, `${tag}: reveal shows the right answer`);
      const base = BASEPTS[turn.difficulty];
      const dists = players.map((p, k) => (plans[k] === null || plans[k] === undefined ? null : Math.abs(plans[k] - answer)));
      const ranks = [...new Set(dists.filter((d) => d !== null))].sort((a, b) => a - b);
      for (const [k, p] of players.entries()) {
        const res = st.results[p.pid];
        if (!res) await fail(`${tag}: no result for ${p.name}`);
        let correct, minBase, maxSpeed = 0;
        if (turn.format === "closest") {
          const rank = dists[k] === null ? null : ranks.indexOf(dists[k]) + 1;
          correct = rank === 1;
          minBase = rank === 1 ? base : rank === 2 ? Math.round(base * sc.closestSecondPercent / 100) : rank === 3 ? Math.round(base * sc.closestThirdPercent / 100) : 0;
          if (res.rank !== (rank ?? undefined)) await fail(`${tag}: ${p.name} closest rank ${res.rank} != ${rank}`);
        } else {
          correct = plans[k] === answer;
          minBase = correct ? base : 0;
          maxSpeed = correct ? sc.speedBonusMax : 0;
        }
        streak[p.pid] = correct ? streak[p.pid] + 1 : 0;
        const streakBonus = correct && streak[p.pid] % sc.streakLength === 0 ? sc.streakBonus : 0;
        if (res.correct !== correct) await fail(`${tag}: ${p.name} correct=${res.correct}, expected ${correct}`);
        if (res.base !== minBase) await fail(`${tag}: ${p.name} base ${res.base}, expected ${minBase}`);
        if (res.speed < 0 || res.speed > maxSpeed) await fail(`${tag}: ${p.name} speed ${res.speed} outside 0..${maxSpeed}`);
        if (res.streak !== streakBonus) await fail(`${tag}: ${p.name} streak bonus ${res.streak}, expected ${streakBonus}`);
        if (res.pts !== (res.base + res.speed + res.streak) * mult) await fail(`${tag}: ${p.name} points don't add up`);
        expected[p.pid] += res.pts;
      }
      if (turn.format !== "closest" && N > 3) {
        const a = st.results[players[0].pid].speed, b = st.results[players[3].pid].speed;
        await assert(a > b, `${tag}: faster right answer earns more speed bonus (${a} > ${b})`);
      }
      const stats = st.stats;
      await assert(stats.correct === players.filter((p) => st.results[p.pid].correct).length && stats.answered === dists.filter((d) => d !== null).length, `${tag}: answer stats ${stats.correct}/${stats.answered} correct`);
      for (const p of players) if (host.state.players.find((x) => x.id === p.pid).score !== expected[p.pid]) await fail(`${tag}: ${p.name} total ${host.state.players.find((x) => x.id === p.pid).score} != ${expected[p.pid]}`);
      void t0;
    }
    await wait((s) => s.phase === "results" && s.round.index === r, `results R${r + 1}`);
    const recap = host.state.round.recap;
    await assert(recap.length === opts.perRound, `R${r + 1}: round recap with ${recap.length} questions`);
    for (const p of host.state.players) if (p.roundScores[r] !== p.gained) await fail(`R${r + 1}: ${p.name} round score mismatch`);
  }
  await wait((s) => s.phase === "final", "final");
  const fin = host.state.players;
  await assert(fin.every((p) => p.score === expected[p.id]), "final scores match: " + fin.map((p) => `${p.name} ${p.score}`).join(", "));
  await assert(fin.every((p) => p.roundScores.reduce((a, b) => a + b, 0) === p.score), "round scores add up to the total");
  if (N > 1) await assert(fin.find((p) => p.id === players[0].pid).score > fin.find((p) => p.id === players[1].pid).score, "the player who knows it all wins");
  host.send({ t: "again" });
  await wait((s) => s.phase === "lobby", "back to lobby");
  await assert(true, "rematch returns to lobby");
  await assert(tv.states.some((st) => st.phase === "reveal" && st.turn?.stats) && tv.states.some((st) => st.phase === "final"), "Presentation Mode followed the whole quiz to the final");
  await assert(tv.states.filter((st) => st.phase === "question").every((st) => st.turn.answer === undefined && !st.turn.results && st.turn.mine === null), "Presentation Mode never sees the answer before the reveal");
  players.forEach((p) => p.ws.close());
  tv.ws.close();
}

try {
  await game(COUNTS[0], { rounds: 5, perRound: 3, difficulty: "auto", scoring: "classic", categoryIds: [] });
  for (const n of COUNTS.slice(1)) await game(n, { rounds: 2, perRound: 4, difficulty: "auto", scoring: "classic", categoryIds: [] });
  await game(Math.max(...COUNTS), { rounds: 1, perRound: 5, difficulty: "easy", scoring: "classic", categoryIds: [content.categories[0].id, content.categories[6].id] });
  console.log("\nALL GOOD");
} catch (e) { await fail(e.message); }
await restore();
process.exit(0);
