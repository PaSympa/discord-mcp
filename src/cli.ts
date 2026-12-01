import { parseArgs } from "node:util";

/** The command-line options. `toolsets` and `readOnly` override the variables they mirror. */
export interface CommandLine {
  toolsets?: string;
  readOnly: boolean;
  help: boolean;
}

/** An invalid startup setting. The entry point prints its message alone, without a stack trace. */
export class SettingError extends Error {}

const SUPPORTED = "Supported options: --toolsets <list>, --read-only, --help.";

export const USAGE = `Usage: discord-mcp [options]

Options:
  --toolsets <list>  Comma-separated toolsets to expose, such as discovery,messages.
                     Overrides DISCORD_MCP_TOOLSETS.
  --read-only        Expose only the read-only tools. Overrides DISCORD_MCP_READ_ONLY.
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
  return { toolsets: toolsets[0], readOnly: values["read-only"], help: values.help };
}

let current: CommandLine = { readOnly: false, help: false };

/** The options the tool registry reads. None until `argv.ts` sets them, so none in tests. */
export function commandLine(): CommandLine {
  return current;
}

export function useCommandLine(options: CommandLine): void {
  current = options;
}
