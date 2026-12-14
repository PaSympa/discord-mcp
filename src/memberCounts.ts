import { RateLimitError, Routes } from "discord.js";
import { z } from "zod";
import { withoutRateLimitWait } from "./batch.js";
import { discord } from "./client.js";

export const memberCountsInfo = z
  .object({
    status: z
      .enum(["cached", "stale", "unavailable"])
      .describe(
        "cached: counts from an earlier call, under 2 minutes old, with no role change through this server since. stale: counts Discord did not refresh, over 2 minutes old or from before a role change made through this server. unavailable: no counts, and memberCount is left out.",
      ),
    age_seconds: z.number().int().optional().describe("Age of the counts, in seconds."),
    retry_after_seconds: z
      .number()
      .int()
      .optional()
      .describe("Seconds before Discord serves fresh counts again, when it rate limited them."),
  })
  .describe("Present when memberCount is not fresh: cached, stale or missing.");

/** Discord serves this route 3 times per window, then answers 429 with Retry-After: 120. */
const TTL_MS = 120_000;
const BUDGET_MS = 5_000;

type Refusal = "rate_limit" | "timeout";

interface Entry {
  counts?: Record<string, number>;
  fetchedAt: number;
  retryAt: number;
  writes: number;
  /** `writes` when the request that got `counts` was sent: a write during it leaves them stale. */
  countedWrites: number;
  inFlight?: Promise<Refusal | undefined>;
}

const byGuild = new Map<string, Entry>();

async function request(guildId: string, entry: Entry): Promise<Refusal | undefined> {
  const writes = entry.writes;
  const signal = AbortSignal.timeout(BUDGET_MS);
  try {
    entry.counts = (await withoutRateLimitWait(() =>
      discord.rest.get(Routes.guildRoleMemberCounts(guildId), { signal }),
    )) as Record<string, number>;
    entry.fetchedAt = Date.now();
    entry.countedWrites = writes;
    return undefined;
  } catch (err) {
    if (err instanceof RateLimitError) {
      entry.retryAt = Date.now() + err.retryAfter;
      return "rate_limit";
    }
    if (signal.aborted) return "timeout";
    throw err;
  }
}

/**
 * The guild's member counts per role, requested at most once per TTL and never past a rate
 * limit. Concurrent calls share one request. Entries of guilds the bot left are dropped.
 */
export async function memberCounts(guildId: string): Promise<{
  counts?: Record<string, number>;
  info?: z.infer<typeof memberCountsInfo>;
  note?: string;
}> {
  const start = Date.now();
  let entry = byGuild.get(guildId);
  if (!entry) {
    for (const id of byGuild.keys()) if (!discord.guilds.cache.has(id)) byGuild.delete(id);
    entry = { fetchedAt: 0, retryAt: 0, writes: 0, countedWrites: 0 };
    byGuild.set(guildId, entry);
  }
  const writesBefore = entry.writes;
  let refusal: Refusal | undefined;
  const outdated =
    !entry.counts || entry.countedWrites !== entry.writes || start - entry.fetchedAt >= TTL_MS;
  if (outdated) {
    if (start < entry.retryAt) refusal = "rate_limit";
    else {
      const current = entry;
      current.inFlight ??= request(guildId, current).finally(() => {
        current.inFlight = undefined;
      });
      refusal = await current.inFlight;
    }
  }
  const { counts, fetchedAt, retryAt, countedWrites } = entry;
  // A request this call joined may have been sent before a write that this call follows.
  const behind = countedWrites < writesBefore;
  if (outdated && !refusal && !behind) return { counts };
  const now = Date.now();
  const age = counts && Math.floor((now - fetchedAt) / 1000);
  const retry =
    refusal === "rate_limit" ? Math.max(1, Math.round((retryAt - now) / 1000)) : undefined;
  const why =
    refusal === "rate_limit"
      ? `Discord rate limited the member counts; it serves them again in about ${retry} s.`
      : refusal === "timeout"
        ? `Discord did not send the member counts within ${BUDGET_MS / 1000} s.`
        : "These member counts were requested before a role change made through this server; call again for fresh ones.";
  const stale = refusal !== undefined || behind;
  return {
    counts,
    info: {
      status: !counts ? "unavailable" : stale ? "stale" : "cached",
      ...(age !== undefined && { age_seconds: age }),
      ...(retry !== undefined && { retry_after_seconds: retry }),
    },
    ...(stale && {
      note: counts
        ? `${why} memberCount comes from counts ${age} s old.`
        : `${why} memberCount is left out.`,
    }),
  };
}

/**
 * Runs a write that can change the guild's member counts, then marks its cached counts stale,
 * even when the write fails: one that timed out may still have gone through.
 */
export async function changingMemberCounts<T>(guildId: string, write: () => Promise<T>) {
  try {
    return await write();
  } finally {
    const entry = byGuild.get(guildId);
    if (entry) entry.writes++;
  }
}
