// Content database: categories, questions and settings.
// One global Durable Object with SQLite storage. Edited through the admin dashboard.
import { DurableObject } from "cloudflare:workers";
import { DEFAULT_SETTINGS, SEED_CATEGORIES, type Format, type SeedQuestion, type Settings } from "./seed";
import type { Env } from "./worker";
import { EXTRA_QUESTIONS, EXTRA_QUESTIONS_V3, GEAR_UPDATES } from "./seed2";

export interface Category { id: number; slug: string; name: string; active: number; sort: number; description: string; art: string; color: string }
export interface Question {
  id: number; category_id: number; format: Format; difficulty: number; prompt: string;
  options: string[]; answer: number; clues: string[]; fact: string; unit: string; media: string; explain: string; art: string; active: number;
}

export const FORMATS: Format[] = ["mc", "tf", "year", "who", "track", "closest"];
export const CATEGORY_ARTS = ["tower", "tower2", "vinyl", "lightning", "discoball", "headphones", "smiley", "cassette", "laser", "speaker"];
export const CATEGORY_COLORS = ["pink", "violet", "sunset", "red", "cyan", "acid"];

export interface GameContent {
  categories: { id: number; slug: string; name: string }[];
  questions: Question[];
  settings: Settings;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

function cleanText(v: unknown, max = 300): string {
  return String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function deepMerge<T>(base: T, patch: any): T {
  if (typeof base !== "object" || base === null) return (patch ?? base) as T;
  const out: any = Array.isArray(base) ? [...(base as any)] : { ...base };
  for (const k of Object.keys(base as any)) {
    if (patch && k in patch) {
      const bv = (base as any)[k];
      out[k] = typeof bv === "number" ? (Number.isFinite(Number(patch[k])) ? Number(patch[k]) : bv) : deepMerge(bv, patch[k]);
    }
  }
  return out;
}

// Turns a seed question (correct option first) into database columns.
function seedRow(q: SeedQuestion) {
  if (q.f === "tf") return { options: ["True", "False"], answer: q.t ? 0 : 1 };
  if (q.f === "closest") return { options: [], answer: q.n ?? 0 };
  return { options: q.o ?? [], answer: 0 };
}

// Validates a question coming from the admin dashboard. Returns an error message or the clean row.
export function validateQuestion(body: any, cur?: Question): { error: string } | Omit<Question, "id" | "active"> {
  const format = (body.format ?? cur?.format) as Format;
  if (!FORMATS.includes(format)) return { error: "Unknown format" };
  const difficulty = Math.min(4, Math.max(1, Math.round(Number(body.difficulty ?? cur?.difficulty ?? 2)) || 2));
  const prompt = body.prompt !== undefined ? cleanText(body.prompt, 400) : cur?.prompt ?? "";
  let options: string[] = Array.isArray(body.options) ? body.options.map((o: unknown) => cleanText(o, 120)) : cur?.options ?? [];
  let answer = body.answer !== undefined ? Number(body.answer) : cur?.answer ?? 0;
  const clues: string[] = (Array.isArray(body.clues) ? body.clues.map((c: unknown) => cleanText(c, 200)) : cur?.clues ?? []).filter(Boolean).slice(0, 6);
  const fact = body.fact !== undefined ? cleanText(body.fact, 300) : cur?.fact ?? "";
  const unit = body.unit !== undefined ? cleanText(body.unit, 20) : cur?.unit ?? "";
  const media = body.media !== undefined ? cleanText(body.media, 500) : cur?.media ?? "";
  const explain = body.explain !== undefined ? cleanText(body.explain, 300) : cur?.explain ?? "";
  const art = body.art !== undefined ? cleanText(body.art, 40).toLowerCase() : cur?.art ?? "";
  if (art && !/^[a-z0-9-]+$/.test(art)) return { error: "Picture keys use only a-z, 0-9 and -" };
  if (media && !/^https:\/\//i.test(media)) return { error: "Audio links must start with https://" };
  if (format === "tf") { options = ["True", "False"]; answer = answer ? 1 : 0; }
  else if (format === "closest") { options = []; if (!Number.isFinite(answer)) return { error: "The answer must be a number" }; }
  else {
    options = options.filter(Boolean);
    if (options.length < 2 || options.length > 4) return { error: "Give 2 to 4 answer options" };
    if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) return { error: "Answer options must be different" };
    if (format === "year" && !options.every((o) => /^\d{3,4}$/.test(o))) return { error: "Guess-the-year options must be years" };
    answer = Math.round(answer);
    if (!(answer >= 0 && answer < options.length)) return { error: "Mark the correct option" };
  }
  if (format === "who") { if (clues.length < 2) return { error: "Who Am I needs at least 2 clues" }; }
  else if (!prompt) return { error: "The question text is required" };
  const category_id = Number(body.category_id ?? cur?.category_id) || 0;
  return { category_id, format, difficulty, prompt: format === "who" && !prompt ? "Who am I?" : prompt, options, answer, clues: format === "who" ? clues : [], fact, unit: format === "closest" ? unit : "", media, explain, art };
}

export class Content extends DurableObject<Env> {
  sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    ctx.blockConcurrencyWhile(async () => this.migrate());
  }

  migrate() {
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE, name TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0,
        description TEXT NOT NULL DEFAULT '', art TEXT NOT NULL DEFAULT 'vinyl', color TEXT NOT NULL DEFAULT 'pink');
      CREATE TABLE IF NOT EXISTS questions (id INTEGER PRIMARY KEY AUTOINCREMENT, category_id INTEGER NOT NULL, format TEXT NOT NULL, difficulty INTEGER NOT NULL DEFAULT 2,
        prompt TEXT NOT NULL DEFAULT '', options TEXT NOT NULL DEFAULT '[]', answer REAL NOT NULL DEFAULT 0, clues TEXT NOT NULL DEFAULT '[]',
        fact TEXT NOT NULL DEFAULT '', unit TEXT NOT NULL DEFAULT '', media TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1);
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    `);
    const seeded = this.sql.exec("SELECT value FROM settings WHERE key = 'seeded'").toArray();
    const cols = this.sql.exec("PRAGMA table_info(questions)").toArray().map((c) => c.name);
    if (!cols.includes("explain")) this.sql.exec("ALTER TABLE questions ADD COLUMN explain TEXT NOT NULL DEFAULT ''");
    if (!cols.includes("art")) this.sql.exec("ALTER TABLE questions ADD COLUMN art TEXT NOT NULL DEFAULT ''");
    if (!seeded.length) this.seed();
    this.contentUpdates();
  }

  // Versioned content updates for the live database (the seed only runs once).
  // Add a block `if (v < N) { ...; set content_v = N }` for every change that must reach the live game.
  contentUpdates() {
    const row = this.sql.exec("SELECT value FROM settings WHERE key = 'content_v'").toArray()[0];
    const v = row ? Number(row.value) : 1;
    if (v < 2) {
      // v2 (2026-12-07): ~190 new questions, gear explainers and reveal pictures.
      this.ctx.storage.transactionSync(() => {
        for (const [slug, qs] of Object.entries(EXTRA_QUESTIONS)) {
          const cat = this.sql.exec("SELECT id FROM categories WHERE slug = ?", slug).toArray()[0];
          if (!cat) continue;
          for (const q of qs) this.insertQuestion(cat.id as number, seedToQuestion(q));
        }
        for (const u of GEAR_UPDATES) this.sql.exec("UPDATE questions SET explain = ?, art = ? WHERE prompt = ?", u.g ?? "", u.a, u.q);
        this.sql.exec("INSERT OR REPLACE INTO settings (key, value) VALUES ('content_v', '2')");
      });
    }
    if (v < 3) {
      // v3 (2026-12-07): Who Am I for the rest of Phil's artists, with portraits.
      this.ctx.storage.transactionSync(() => {
        for (const [slug, qs] of Object.entries(EXTRA_QUESTIONS_V3)) {
          const cat = this.sql.exec("SELECT id FROM categories WHERE slug = ?", slug).toArray()[0];
          if (!cat) continue;
          for (const q of qs) this.insertQuestion(cat.id as number, seedToQuestion(q));
        }
        this.sql.exec("INSERT OR REPLACE INTO settings (key, value) VALUES ('content_v', '3')");
      });
    }
  }

  insertQuestion(categoryId: number, q: Omit<Question, "id" | "active" | "category_id" | "explain" | "art"> & { explain?: string; art?: string }) {
    return this.sql.exec(
      "INSERT INTO questions (category_id, format, difficulty, prompt, options, answer, clues, fact, unit, media, explain, art) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *",
      categoryId, q.format, q.difficulty, q.prompt, JSON.stringify(q.options), q.answer, JSON.stringify(q.clues), q.fact, q.unit, q.media, q.explain ?? "", q.art ?? "",
    ).one();
  }

  seed() {
    this.ctx.storage.transactionSync(() => {
      SEED_CATEGORIES.forEach((c, i) => {
        const id = this.sql.exec("INSERT INTO categories (slug, name, sort, description, art, color) VALUES (?, ?, ?, ?, ?, ?) RETURNING id",
          c.slug, c.name, i, c.description, c.art, c.color).one().id as number;
        for (const q of c.questions) {
          this.insertQuestion(id, seedToQuestion(q));
        }
      });
      this.sql.exec("INSERT INTO settings (key, value) VALUES ('game', ?), ('seeded', '1'), ('content_v', '1')", JSON.stringify(DEFAULT_SETTINGS));
    });
  }

  getSettings(): Settings {
    const row = this.sql.exec("SELECT value FROM settings WHERE key = 'game'").toArray()[0];
    return deepMerge(DEFAULT_SETTINGS, row ? JSON.parse(row.value as string) : {});
  }

  rowToQuestion(r: any): Question {
    return { ...r, options: JSON.parse(r.options || "[]"), clues: JSON.parse(r.clues || "[]"), answer: Number(r.answer) };
  }

  // ---- RPC used by game rooms ------------------------------------------------
  async getGameContent(): Promise<GameContent> {
    const categories = this.sql.exec("SELECT id, slug, name FROM categories WHERE active = 1 ORDER BY sort, id").toArray() as any[];
    const ids = categories.map((c) => c.id as number);
    const questions = (this.sql.exec(
      `SELECT * FROM questions WHERE active = 1 AND category_id IN (${ids.map(() => "?").join(",") || "NULL"})`, ...ids,
    ).toArray()).map((r) => this.rowToQuestion(r));
    return { categories, questions, settings: this.getSettings() };
  }

  async publicCategories() {
    return this.sql.exec(`SELECT c.id, c.slug, c.name, c.description, c.art, c.color,
      (SELECT COUNT(*) FROM questions q WHERE q.category_id = c.id AND q.active = 1) AS questions
      FROM categories c WHERE c.active = 1 ORDER BY c.sort, c.id`).toArray();
  }

  async publicSettings() {
    return this.getSettings();
  }

  // ---- Admin HTTP API (auth is checked in the worker) ------------------------
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const parts = url.pathname.replace(/^\/api\/admin\/?/, "").split("/").filter(Boolean);
    const [resource, idStr] = parts;
    const id = idStr ? Number(idStr) : null;
    const body: any = ["POST", "PUT", "PATCH"].includes(req.method) ? await req.json().catch(() => ({})) : {};

    try {
      if (resource === "content" && req.method === "GET") {
        return json({
          categories: this.sql.exec("SELECT * FROM categories ORDER BY sort, id").toArray(),
          arts: CATEGORY_ARTS,
          colors: CATEGORY_COLORS,
          formats: FORMATS,
          questions: this.sql.exec("SELECT * FROM questions ORDER BY category_id, difficulty, id").toArray().map((r) => this.rowToQuestion(r)),
          settings: this.getSettings(),
        });
      }

      if (resource === "settings" && req.method === "PUT") {
        const merged = deepMerge(DEFAULT_SETTINGS, body);
        this.sql.exec("INSERT OR REPLACE INTO settings (key, value) VALUES ('game', ?)", JSON.stringify(merged));
        return json(merged);
      }

      if (resource === "settings" && req.method === "DELETE") {
        this.sql.exec("INSERT OR REPLACE INTO settings (key, value) VALUES ('game', ?)", JSON.stringify(DEFAULT_SETTINGS));
        return json(DEFAULT_SETTINGS);
      }

      if (resource === "categories") {
        if (req.method === "POST") {
          const name = cleanText(body.name, 60);
          if (!name) return json({ error: "Name is required" }, 400);
          const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString(36);
          const sort = (this.sql.exec("SELECT COALESCE(MAX(sort), 0) + 1 AS s FROM categories").one().s as number);
          return json(this.sql.exec("INSERT INTO categories (slug, name, sort) VALUES (?, ?, ?) RETURNING *", slug, name, sort).one());
        }
        if (req.method === "PUT" && id) {
          const cur = this.sql.exec("SELECT * FROM categories WHERE id = ?", id).toArray()[0] as any;
          if (!cur) return json({ error: "Not found" }, 404);
          const name = body.name !== undefined ? cleanText(body.name, 60) || cur.name : cur.name;
          const active = body.active !== undefined ? (body.active ? 1 : 0) : cur.active;
          const sort = body.sort !== undefined ? Number(body.sort) || 0 : cur.sort;
          const description = body.description !== undefined ? cleanText(body.description, 200) : cur.description;
          const art = CATEGORY_ARTS.includes(body.art) ? body.art : cur.art;
          const color = CATEGORY_COLORS.includes(body.color) ? body.color : cur.color;
          return json(this.sql.exec("UPDATE categories SET name = ?, active = ?, sort = ?, description = ?, art = ?, color = ? WHERE id = ? RETURNING *", name, active, sort, description, art, color, id).one());
        }
        if (req.method === "DELETE" && id) {
          this.sql.exec("DELETE FROM questions WHERE category_id = ?", id);
          this.sql.exec("DELETE FROM categories WHERE id = ?", id);
          return json({ ok: true });
        }
      }

      if (resource === "questions") {
        if (req.method === "POST") {
          const v = validateQuestion(body);
          if ("error" in v) return json(v, 400);
          if (!v.category_id || !this.sql.exec("SELECT id FROM categories WHERE id = ?", v.category_id).toArray().length) return json({ error: "Pick a category" }, 400);
          return json(this.rowToQuestion(this.insertQuestion(v.category_id, v)));
        }
        if (req.method === "PUT" && id) {
          const raw = this.sql.exec("SELECT * FROM questions WHERE id = ?", id).toArray()[0];
          if (!raw) return json({ error: "Not found" }, 404);
          const cur = this.rowToQuestion(raw);
          const active = body.active !== undefined ? (body.active ? 1 : 0) : cur.active;
          const v = validateQuestion(body, cur);
          if ("error" in v) return json(v, 400);
          return json(this.rowToQuestion(this.sql.exec(
            "UPDATE questions SET category_id = ?, format = ?, difficulty = ?, prompt = ?, options = ?, answer = ?, clues = ?, fact = ?, unit = ?, media = ?, explain = ?, art = ?, active = ? WHERE id = ? RETURNING *",
            v.category_id, v.format, v.difficulty, v.prompt, JSON.stringify(v.options), v.answer, JSON.stringify(v.clues), v.fact, v.unit, v.media, v.explain, v.art, active, id,
          ).one()));
        }
        if (req.method === "DELETE" && id) {
          this.sql.exec("DELETE FROM questions WHERE id = ?", id);
          return json({ ok: true });
        }
      }
      return json({ error: "Not found" }, 404);
    } catch (e: any) {
      return json({ error: String(e?.message || e) }, 500);
    }
  }
}

function seedToQuestion(q: SeedQuestion) {
  const { options, answer } = seedRow(q);
  return {
    format: q.f, difficulty: q.d, prompt: q.f === "who" ? "Who am I?" : q.q ?? "", options, answer,
    clues: q.clues ?? [], fact: q.x ?? "", unit: q.u ?? "", media: q.m ?? "", explain: q.g ?? "", art: q.a ?? "",
  };
}
