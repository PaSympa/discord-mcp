/**
 * Applies the process's command line. `index.ts` imports it first: the tool registry reads
 * the options when it loads, and `--help` answers before the Discord client loads.
 */
import { USAGE, parseCommandLine, useCommandLine } from "./cli.js";

try {
  const options = parseCommandLine(process.argv.slice(2));
  if (options.help) {
    console.error(USAGE);
    process.exit(0);
  }
  useCommandLine(options);
} catch (err) {
  console.error(`discord-mcp: ${(err as Error).message}`);
  process.exit(1);
}
