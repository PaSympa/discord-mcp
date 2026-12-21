import { parseArgs } from "node:util";

/** The command-line options. Each setting overrides the variable it mirrors. */
export interface CommandLine {
  toolsets?: string;
  readOnly: boolean;
  noGuildMembers: boolean;
  help: boolean;
}

/** An invalid startup setting. The entry point prints its message alone, without a stack trace. */
export class SettingError extends Error {}

const ESCAPES: Record<string, string> = { "\n": "\\n", "\r": "\\r", "\t": "\\t" };

/**
 * The stderr line for a SettingError. The message can echo a setting value: its control
 * characters are escaped, so a newline in it cannot split the line or fake another one.
 */
export function settingErrorLine(message: string): string {
  const escaped = message.replace(
    /[\p{Cc}\u2028\u2029]/gu,
    (c) => ESCAPES[c] ?? `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
  return `discord-mcp: ${escaped}`;
}

const SWITCH_ON = ["true", "1", "yes", "on"];
const SWITCH_OFF = ["false", "0", "no", "off"];

/**
 * Parses the value of the on/off variable `name` (trimmed, case-insensitive). Unset or
 * empty gives `unset`. Unlike the lenient intent flags in client.ts, any other value
 * throws at startup: a typo must not silently pick the less safe setting.
 */
export function parseSwitch(name: string, value: string | undefined, unset: boolean): boolean {
  const raw = value?.trim() ?? "";
  const normalized = raw.toLowerCase();
  if (normalized === "") return unset;
  if (SWITCH_ON.includes(normalized)) return true;
  if (SWITCH_OFF.includes(normalized)) return false;
  throw new SettingError(
    `Invalid ${name}: "${raw}". ` +
      `Accepted: ${SWITCH_ON.join(", ")} to enable it; ${SWITCH_OFF.join(", ")} to disable it.`,
  );
}

/** Reads DISCORD_MCP_TRANSPORT, trimmed and case-insensitive. Unset or empty means stdio. */
export function selectTransport(): "stdio" | "http" {
  const raw = process.env.DISCORD_MCP_TRANSPORT?.trim() ?? "";
  const value = raw.toLowerCase();
  if (value === "" || value === "stdio") return "stdio";
  if (value === "http") return "http";
  throw new SettingError(
    `Invalid DISCORD_MCP_TRANSPORT: "${raw}". Accepted: stdio (the default) or http.`,
  );
}

const SUPPORTED = "Supported options: --toolsets <list>, --read-only, --no-guild-members, --help.";

export const USAGE = `Usage: discord-mcp [options]

Options:
  --toolsets <list>  Comma-separated toolsets to expose, such as discovery,messages.
                     Overrides DISCORD_MCP_TOOLSETS.
  --read-only        Expose only the read-only tools. Overrides DISCORD_MCP_READ_ONLY.
  --no-guild-members Connect without the Server Members privileged intent.
                     Overrides DISCORD_GUILD_MEMBERS.
  -h, --help         Print this help and exit.

Every other setting, DISCORD_TOKEN first, is an environment variable:
https://pasympa.github.io/discord-mcp/configuration/`;

function parse(args: string[]) {
  try {
    return parseArgs({
      args,
      options: {
        toolsets: { type: "string", multiple: true },
        "read-only": { type: "boolean", default: false },
        "no-guild-members": { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
      strict: true,
      allowPositionals: false,
    }).values;
  } catch (err) {
    const message = (err as Error).message.replace(/\s*\n\s*/g, " ").replace(/\.?$/, ".");
    throw new SettingError(`${message} ${SUPPORTED}`, {
      cause: err,
    });
  }
}

/**
 * Parses the arguments that follow the script path. A repeated `--toolsets` is refused: a
 * launcher that appends its own default must not silently replace the list given before it.
 * @throws {SettingError} On an unknown or repeated option, a positional argument, or a missing value.
 */
export function parseCommandLine(args: string[]): CommandLine {
  const values = parse(args);
  const toolsets = values.toolsets ?? [];
  if (toolsets.length > 1)
    throw new SettingError(
      `Option '--toolsets' is given ${toolsets.length} times: give one list. ${SUPPORTED}`,
    );
  return {
    toolsets: toolsets[0],
    readOnly: values["read-only"],
    noGuildMembers: values["no-guild-members"],
    help: values.help,
  };
}

let current: CommandLine = { readOnly: false, noGuildMembers: false, help: false };

/** The options the tool registry and the Discord client read. None until `argv.ts` sets them. */
export function commandLine(): CommandLine {
  return current;
}

export function useCommandLine(options: CommandLine): void {
  current = options;
}
