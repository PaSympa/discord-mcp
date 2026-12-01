import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { Events, Routes } from "discord.js";
import { discord, ensureConnected, restWithoutRetry } from "../../src/client.js";

// Runs in its own process: src/client.ts reads DISCORD_TOKEN once, at import. Only the
// gateway is stubbed, so the real login() strips the token prefix as in production.
async function main() {
  const headers: string[] = [];
  const server = createServer((req, res) => {
    headers.push(req.headers.authorization ?? "");
    res.setHeader("content-type", "application/json");
    res.end("{}");
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const api = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  (discord.ws as unknown as { connect: () => Promise<void> }).connect = async () => {
    discord.emit(Events.ClientReady, discord as never);
  };
  discord.rest.options.api = api;
  restWithoutRetry().options.api = api;

  await ensureConnected();
  await discord.rest.get(Routes.user());
  await restWithoutRetry().get(Routes.user());

  server.close();
  process.stdout.write(JSON.stringify({ main: headers[0], noRetry: headers[1] }), () =>
    process.exit(0),
  );
}

void main();
