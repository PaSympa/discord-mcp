#!/usr/bin/env node
/**
 * discord-mcp: entry point, on stdio unless DISCORD_MCP_TRANSPORT=http selects the
 * Streamable HTTP server in `http.ts`. Server construction lives in `server.ts` (testable
 * via in-memory transport); the Discord client in `client.ts`.
 */
// First: --help answers, and the options are set, before anything else loads.
import "./argv.js";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { readFileSync } from "fs";
import type { Server } from "http";
import type { AddressInfo } from "net";
import { join } from "path";
import { PassThrough, finished } from "stream";
import type { Server as McpServer } from "@modelcontextprotocol/server";
import { SettingError } from "./cli.js";
import { discord } from "./client.js";
import { startDmRelay } from "./dmRelay.js";
import { dmRelayEnabled } from "./dmRelayStore.js";

const pkg = JSON.parse(readFileSync(join(__dirname, "..", "package.json"), "utf-8"));
const version: string = pkg.version;

/** How long in-flight HTTP responses may run after SIGINT or SIGTERM before the process exits. */
const SHUTDOWN_GRACE_MS = 5_000;

/** How long requests in flight may run after the stdio client closes stdin before the process exits. */
const DISCONNECT_GRACE_MS = 5_000;

let httpServer: Server | undefined;

/** Reads DISCORD_MCP_TRANSPORT, trimmed and case-insensitive. Unset or empty means stdio. */
function selectTransport(): "stdio" | "http" {
  const raw = process.env.DISCORD_MCP_TRANSPORT?.trim() ?? "";
  const value = raw.toLowerCase();
  if (value === "" || value === "stdio") return "stdio";
  if (value === "http") return "http";
  throw new SettingError(
    `Invalid DISCORD_MCP_TRANSPORT: "${raw}". Accepted: stdio (the default) or http.`,
  );
}

async function main() {
  // Imported here: the settings it reads when it loads throw into the catch below, not uncaught.
  const { createServer } = await import("./server.js");
  const mode = selectTransport();
  // The relay listens for DMs from startup, not from the first tool call.
  if (dmRelayEnabled()) startDmRelay();
  if (mode === "http") return serveHttp(() => createServer(version));
  finished(process.stdin, { writable: false }, () =>
    setTimeout(shutdown, DISCONNECT_GRACE_MS).unref(),
  );
  // The SDK transport closes on stdin EOF and drops the requests in flight: it reads a copy that never ends.
  const input = new PassThrough();
  process.stdin.pipe(input, { end: false });
  const transport = new StdioServerTransport(input, process.stdout);
  const server = createServer(version);
  // It also closes on a stdout error and stops reading: stdin must still drain for its EOF to arrive.
  server.onclose = () => {
    process.stdin.unpipe(input);
    process.stdin.resume();
  };
  await server.connect(transport);
  console.error(`discord-mcp v${version} running on stdio.`);
}

async function serveHttp(newServer: () => McpServer) {
  // Imported on demand, so that stdio never loads the HTTP stack.
  const { exposureWarning, readHttpConfig, startHttpServer } = await import("./http.js");
  const config = readHttpConfig();
  httpServer = await startHttpServer(config, newServer);
  const { port } = httpServer.address() as AddressInfo;
  const host = config.host.includes(":") ? `[${config.host}]` : config.host;
  console.error(
    `discord-mcp v${version} listening on http://${host}:${port}/mcp. Allowed Host names: ${config.allowedHosts.join(", ")}.`,
  );
  const warning = exposureWarning(config);
  if (warning) console.error(warning);
}

function shutdown() {
  console.error("Shutting down discord-mcp...");
  if (!httpServer) {
    discord.destroy();
    process.exit(0);
  }
  // Tool calls still in flight need the Discord client: destroy it once their responses are sent.
  setTimeout(() => process.exit(0), SHUTDOWN_GRACE_MS).unref();
  httpServer.close(() => void discord.destroy());
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
// Otherwise the uncaughtException log below loops forever on a broken stderr.
process.stderr.on("error", () => {});
process.on("unhandledRejection", (reason) => console.error("Unhandled rejection:", reason));
process.on("uncaughtException", (err) => console.error("Uncaught exception:", err));

main().catch((err) => {
  if (err instanceof SettingError) console.error(`discord-mcp: ${err.message}`);
  else console.error("Fatal:", err);
  discord.destroy();
  process.exit(1);
});
