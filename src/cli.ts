import { parseArgs } from "node:util";

/** The command-line options. `toolsets` and `readOnly` override the variables they mirror. */
export interface CommandLine {
  toolsets?: string;
  readOnly: boolean;
  help: boolean;
}

const SUPPORTED = "Supported options: --toolsets <list>, --read-only, --help.";

export const USAGE = `Usage: discord-mcp [options]

Options:
  --toolsets <list>  Comma-separated toolsets to expose, such as discovery,messages.
                     Overrides DISCORD_MCP_TOOLSETS.
  --read-only        Expose only the read-only tools. Overrides DISCORD_MCP_READ_ONLY.
  -h, --help         Print this help and exit.

Every other setting, DISCORD_TOKEN first, is an environment variable:
https://pasympa.github.io/discord-mcp/configuration/`;

/**
 * Parses the arguments that follow the script path.
 * @throws {Error} On an unknown option, a positional argument, or an option missing its value.
 */
export function parseCommandLine(args: string[]): CommandLine {
  try {
    const { values } = parseArgs({
      args,
      options: {
        toolsets: { type: "string" },
        "read-only": { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
      strict: true,
      allowPositionals: false,
    });
    return { toolsets: values.toolsets, readOnly: values["read-only"], help: values.help };
  } catch (err) {
    throw new Error(`${(err as Error).message.replace(/\.?$/, ".")} ${SUPPORTED}`, {
      cause: err,
    });
  }
}

let current: CommandLine = { readOnly: false, help: false };

/** The options the tool registry reads. None until `argv.ts` sets them, so none in tests. */
export function commandLine(): CommandLine {
  return current;
}

export function useCommandLine(options: CommandLine): void {
  current = options;
}
