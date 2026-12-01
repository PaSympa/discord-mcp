import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";

const ROOT = join(__dirname, "..");
const PROBE = join("test", "fixtures", "auth-headers.ts");
const TOKEN = "placeholder-not-a-real-key";

for (const token of [TOKEN, `Bot ${TOKEN}`, `Bearer ${TOKEN}`]) {
  test(`the no-retry REST client authenticates like the main client with "${token}"`, async () => {
    const { stdout } = await promisify(execFile)(process.execPath, ["--import", "tsx", PROBE], {
      cwd: ROOT,
      env: { ...process.env, DISCORD_TOKEN: token },
      timeout: 30_000,
    });
    const { main, noRetry } = JSON.parse(stdout) as { main: string; noRetry: string };
    assert.equal(main, `Bot ${TOKEN}`);
    assert.equal(noRetry, main);
  });
}
