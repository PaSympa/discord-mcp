import { DiscordAPIError } from "discord.js";
import { ZodError } from "zod";

/** Plain-language hints for the Discord API error codes most likely to surface through these tools. */
const DISCORD_ERROR_HINTS: Record<number, string> = {
  10003: "Unknown channel; check channel_id.",
  10004: "Unknown guild; the bot is not in that server or guild_id is wrong.",
  10007: "Unknown member; the user is not in that server or user_id is wrong.",
  10008: "Unknown message; wrong message_id, or it was already deleted.",
  10011: "Unknown role; check role_id.",
  10013: "Unknown user; check user_id.",
  10026: "Unknown ban; the user is not banned.",
  50001:
    "Missing access; the bot is not in the guild, cannot see this channel, or lacks Read Message History to fetch a single message.",
  50013: "Missing permissions; the bot lacks the permission this action requires.",
  50035: "Invalid form body; one or more arguments are invalid.",
  500000:
    "None of the users were banned. Known causes: IDs that match no user, or users already banned.",
};

/** The sentences of a tool description that name a permission it requires. */
function requiredPermissions(description: string): string {
  const sentences = description.match(/[^.]+\./g) ?? [];
  return sentences
    .filter((s) => /\brequires\b/i.test(s) && /\bpermissions?\b/i.test(s))
    .map((s) => s.trim())
    .join(" ");
}

/**
 * Formats an error for the MCP client, surfacing DiscordAPIError code/status and an actionable hint.
 * Discord never says which permission is missing: with the called tool's `description`, a 50013
 * quotes every sentence that names one, since the first alone can name one the bot has.
 */
export function formatToolError(err: unknown, description = ""): string {
  if (err instanceof ZodError) {
    const detail = err.issues
      .map((i) => {
        const path = i.path.join(".");
        return path ? `${path}: ${i.message}` : i.message;
      })
      .join("; ");
    return `Invalid arguments. ${detail}`;
  }
  if (err instanceof DiscordAPIError) {
    const code = Number(err.code);
    const hint = DISCORD_ERROR_HINTS[code];
    const base = `Discord API error ${err.code} (HTTP ${err.status}): ${err.message}`;
    const requires = code === 50013 ? requiredPermissions(description) : "";
    const message = hint ? `${base}. ${hint}` : base;
    return requires ? `${message} From this tool's description: ${requires}` : message;
  }
  // @discordjs/rest aborts a request at its timeout, after Discord may have acted on it.
  if (err instanceof Error && err.name === "AbortError")
    return "The request to Discord timed out and was aborted. It may or may not have taken effect: a message may have been posted. Check the channel before retrying.";
  return err instanceof Error ? err.message : String(err);
}
