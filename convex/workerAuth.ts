import { internal } from "./_generated/api";
import type { ActionCtx } from "./_generated/server";

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get("authorization");
  if (!auth || !auth.startsWith("Bearer ")) {
    return null;
  }
  const presented = auth.slice("Bearer ".length).trim();
  return presented || null;
}

export function verifyGlobalWorkerToken(presented: string): boolean {
  const current = process.env.BLANCHEALTH_WORKER_TOKEN?.trim();
  const next = process.env.BLANCHEALTH_WORKER_TOKEN_NEXT?.trim();

  if (current && constantTimeEqual(presented, current)) return true;
  if (next && constantTimeEqual(presented, next)) return true;
  return false;
}

/**
 * Memverifikasi worker token terbatas (bukan deploy key Convex).
 * Mendukung dua token aktif sementara (`BLANCHEALTH_WORKER_TOKEN` dan
 * `BLANCHEALTH_WORKER_TOKEN_NEXT`) untuk rotasi tanpa downtime.
 */
export function verifyWorkerToken(request: Request): boolean {
  const presented = extractBearerToken(request);
  if (!presented) return false;
  return verifyGlobalWorkerToken(presented);
}

export type WorkerAuthResult =
  | { ok: true; workerId?: string }
  | { ok: false; status: 401 | 403; error: string };

/**
 * Memverifikasi request worker menggunakan per-worker token (`tokenHash` di
 * `workerHeartbeats`) dan tetap kompatibel mundur dengan global
 * `BLANCHEALTH_WORKER_TOKEN` / `BLANCHEALTH_WORKER_TOKEN_NEXT` jika worker
 * belum memiliki `tokenHash`. Menolak worker yang `enabled === false` (403).
 */
export async function authenticateWorker(
  ctx: ActionCtx,
  request: Request,
  options?: { workerId?: string },
): Promise<WorkerAuthResult> {
  const presented = extractBearerToken(request);
  if (!presented) {
    return { ok: false, status: 401, error: "unauthorized" };
  }

  const presentedHash = await sha256Hex(presented);
  const headerWorkerId = request.headers.get("x-worker-id")?.trim() || undefined;
  const targetWorkerId = options?.workerId?.trim() || headerWorkerId;

  const lookup = await ctx.runQuery(internal.worker.lookupWorkerAuth, {
    workerId: targetWorkerId,
    tokenHash: presentedHash,
  });

  if (lookup.mode === "per_worker") {
    if (!lookup.tokenMatches) {
      return { ok: false, status: 401, error: "unauthorized" };
    }
    if (!lookup.enabled) {
      return { ok: false, status: 403, error: "worker_disabled" };
    }
    return { ok: true, workerId: lookup.workerId };
  }

  if (!verifyGlobalWorkerToken(presented)) {
    return { ok: false, status: 401, error: "unauthorized" };
  }
  if (!lookup.enabled) {
    return { ok: false, status: 403, error: "worker_disabled" };
  }
  return { ok: true, workerId: lookup.workerId };
}
