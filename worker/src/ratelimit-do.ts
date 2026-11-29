/**
 * Atomic SQLite-backed Durable Object for rate limits, session export quotas, and single-use tokens.
 *
 * Single-threaded per DO key + synchronous SQLite storage.sql.exec() eliminates KV GET+PUT TOCTOU races
 * under concurrent bursts (e.g. 10 parallel POST /api/link, GET /api/export, or GET /dl/<token> requests).
 */

interface LimitReq {
  key: string;
  limit: number;
  windowMs: number;
  nowMs?: number;
}

interface OnceReq {
  key: string;
  ttlMs: number;
  nowMs?: number;
}

interface PeekReq {
  key: string;
  limit: number;
  nowMs?: number;
}

interface DeleteReq {
  key: string;
}

export class RateLimiterDO {
  private readonly ctx: DurableObjectState;
  private initialized = false;

  constructor(ctx: DurableObjectState) {
    this.ctx = ctx;
  }

  private ensureTables(): void {
    if (this.initialized) return;
    this.ctx.storage.sql.exec(
      `CREATE TABLE IF NOT EXISTS limits (
        k TEXT PRIMARY KEY,
        count INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS once (
        k TEXT PRIMARY KEY,
        expires_at INTEGER NOT NULL
      );`,
    );
    this.initialized = true;
  }

  /** Schedule a purge so expired rows (hashed email/IP counters, used-token markers) leave disk on time. */
  private async scheduleCleanup(expiresAt: number): Promise<void> {
    const current = await this.ctx.storage.getAlarm();
    if (current === null || current > expiresAt) {
      await this.ctx.storage.setAlarm(expiresAt);
    }
  }

  /** Delete every expired row; re-arm for the next expiry if rows remain. */
  async alarm(): Promise<void> {
    this.ensureTables();
    const nowMs = Date.now();
    this.ctx.storage.sql.exec("DELETE FROM limits WHERE expires_at <= ?", nowMs);
    this.ctx.storage.sql.exec("DELETE FROM once WHERE expires_at <= ?", nowMs);
    const next = this.ctx.storage.sql
      .exec<{ m: number | null }>(
        "SELECT MIN(e) AS m FROM (SELECT expires_at AS e FROM limits UNION ALL SELECT expires_at AS e FROM once)",
      )
      .toArray();
    const m = next[0]?.m;
    if (typeof m === "number") {
      await this.ctx.storage.setAlarm(m);
    }
  }

  async fetch(request: Request): Promise<Response> {
    this.ensureTables();
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    if (path === "/limit") {
      const body = (await request.json()) as LimitReq;
      const nowMs = typeof body.nowMs === "number" ? body.nowMs : Date.now();
      const key = String(body.key || "default");
      const limit = Math.max(1, Math.trunc(body.limit));
      const windowMs = Math.max(1000, Math.trunc(body.windowMs));

      const rows = this.ctx.storage.sql
        .exec<{ count: number; expires_at: number }>(
          "SELECT count, expires_at FROM limits WHERE k = ?",
          key,
        )
        .toArray();

      let count: number;
      let expiresAt: number;
      if (rows.length === 0 || rows[0]!.expires_at <= nowMs) {
        count = 1;
        expiresAt = nowMs + windowMs;
        this.ctx.storage.sql.exec(
          "INSERT OR REPLACE INTO limits (k, count, expires_at) VALUES (?, ?, ?)",
          key,
          count,
          expiresAt,
        );
        await this.scheduleCleanup(expiresAt);
      } else {
        const cur = rows[0]!;
        expiresAt = cur.expires_at;
        if (cur.count >= limit) {
          const retryAfterS = Math.max(1, Math.ceil((expiresAt - nowMs) / 1000));
          return Response.json({ ok: false, count: cur.count, remaining: 0, retryAfterS });
        }
        count = cur.count + 1;
        this.ctx.storage.sql.exec("UPDATE limits SET count = ? WHERE k = ?", count, key);
      }

      const ok = count <= limit;
      const remaining = Math.max(0, limit - count);
      const retryAfterS = Math.max(1, Math.ceil((expiresAt - nowMs) / 1000));
      return Response.json({ ok, count, remaining, retryAfterS });
    }

    if (path === "/peek") {
      const body = (await request.json()) as PeekReq;
      const nowMs = typeof body.nowMs === "number" ? body.nowMs : Date.now();
      const key = String(body.key || "default");
      const limit = Math.max(1, Math.trunc(body.limit));
      const rows = this.ctx.storage.sql
        .exec<{ count: number; expires_at: number }>(
          "SELECT count, expires_at FROM limits WHERE k = ?",
          key,
        )
        .toArray();
      if (rows.length === 0 || rows[0]!.expires_at <= nowMs) {
        return Response.json({ count: 0, remaining: limit });
      }
      const count = rows[0]!.count;
      return Response.json({ count, remaining: Math.max(0, limit - count) });
    }

    if (path === "/once") {
      const body = (await request.json()) as OnceReq;
      const nowMs = typeof body.nowMs === "number" ? body.nowMs : Date.now();
      const key = String(body.key || "default");
      const ttlMs = Math.max(1000, Math.trunc(body.ttlMs));

      const rows = this.ctx.storage.sql
        .exec<{ expires_at: number }>("SELECT expires_at FROM once WHERE k = ?", key)
        .toArray();

      if (rows.length > 0 && rows[0]!.expires_at > nowMs) {
        return Response.json({ ok: false });
      }
      this.ctx.storage.sql.exec(
        "INSERT OR REPLACE INTO once (k, expires_at) VALUES (?, ?)",
        key,
        nowMs + ttlMs,
      );
      await this.scheduleCleanup(nowMs + ttlMs);
      return Response.json({ ok: true });
    }

    if (path === "/delete") {
      const body = (await request.json()) as DeleteReq;
      const key = String(body.key || "default");
      this.ctx.storage.sql.exec("DELETE FROM limits WHERE k = ?", key);
      this.ctx.storage.sql.exec("DELETE FROM once WHERE k = ?", key);
      return Response.json({ ok: true });
    }

    return new Response("Not Found", { status: 404 });
  }
}
