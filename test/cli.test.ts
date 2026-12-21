import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { join } from "node:path";
import {
  commandLine,
  parseCommandLine,
  settingErrorLine,
  useCommandLine,
  type CommandLine,
} from "../src/cli.js";
import { readOnlyMode, selectTools } from "../src/tools/index.js";

const root = join(__dirname, "..");
const SUPPORTED = "Supported options: --toolsets <list>, --read-only, --no-guild-members, --help.";
const NONE: CommandLine = { readOnly: false, noGuildMembers: false, help: false };
const KEYS = ["DISCORD_MCP_TOOLSETS", "DISCORD_MCP_READ_ONLY"] as const;
type Selection = Partial<Record<(typeof KEYS)[number], string>>;

/** Runs fn with these options and exactly these selection variables, then restores both. */
function withSelection<T>(options: Partial<CommandLine>, env: Selection, fn: () => T): T {
  const saved = KEYS.map((key) => [key, process.env[key]] as const);
  const apply = (key: string, value: string | undefined) => {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  };
  try {
    for (const key of KEYS) apply(key, env[key]);
    useCommandLine({ ...NONE, ...options });
    return fn();
  } finally {
    useCommandLine(NONE);
    for (const [key, value] of saved) apply(key, value);
  }
}

const names = (options: Partial<CommandLine>, env: Selection) =>
  withSelection(options, env, () => selectTools().definitions.map((d) => d.name));

test("settingErrorLine escapes the control characters an echoed value can carry", () => {
  assert.equal(settingErrorLine('Invalid X: "ok".'), 'discord-mcp: Invalid X: "ok".');
  assert.equal(
    settingErrorLine('Invalid X: "a\nb\r\tc\u001b[31m\u0000\u007f\u0085\u2028\u2029é".'),
    'discord-mcp: Invalid X: "a\\nb\\r\\tc\\u001b[31m\\u0000\\u007f\\u0085\\u2028\\u2029é".',
  );
});

test("parseCommandLine reads --toolsets, --read-only, --no-guild-members and --help", () => {
  assert.deepEqual(parseCommandLine([]), { toolsets: undefined, ...NONE });
  const both = { ...NONE, toolsets: "discovery,messages", readOnly: true };
  assert.deepEqual(parseCommandLine(["--toolsets", "discovery,messages", "--read-only"]), both);
  assert.deepEqual(parseCommandLine(["--read-only", "--toolsets=discovery,messages"]), both);
  assert.equal(parseCommandLine(["--toolsets="]).toolsets, "");
  assert.equal(parseCommandLine(["--no-guild-members"]).noGuildMembers, true);
  assert.equal(parseCommandLine(["--help"]).help, true);
  assert.equal(parseCommandLine(["-h"]).help, true);
});

test("parseCommandLine refuses any other argument and lists the supported options", () => {
  const refused: [string[], string][] = [
    [["--foo"], "--foo"],
    [["-x"], "-x"],
    [["stdio"], "stdio"],
    [["--", "extra"], "extra"],
    [["--toolsets"], "--toolsets"],
    [["--read-only=true"], "--read-only"],
    [["--toolsets", "discovery", "--toolsets", "all"], "--toolsets' is given 2 times"],
    [["--toolsets=discovery", "--toolsets=messages"], "--toolsets' is given 2 times"],
  ];
  for (const [args, token] of refused) {
    assert.throws(
      () => parseCommandLine(args),
      (err: Error) => err.message.includes(token) && err.message.endsWith(` ${SUPPORTED}`),
      args.join(" "),
    );
  }
});

test("--toolsets selects what DISCORD_MCP_TOOLSETS would, and wins over it", () => {
  const chat = names({}, { DISCORD_MCP_TOOLSETS: "discovery,messages" });
  assert.ok(chat.length > 0 && chat.length < names({}, {}).length);
  assert.deepEqual(names({ toolsets: "discovery,messages" }, {}), chat);
  assert.deepEqual(names({ toolsets: " Discovery, MESSAGES " }, {}), chat);
  assert.deepEqual(
    names({ toolsets: "discovery,messages" }, { DISCORD_MCP_TOOLSETS: "channels" }),
    chat,
  );
  assert.deepEqual(
    names({ toolsets: "discovery,messages" }, { DISCORD_MCP_TOOLSETS: "chanels" }),
    chat,
  );
  assert.deepEqual(names({ toolsets: "all" }, { DISCORD_MCP_TOOLSETS: "channels" }), names({}, {}));
});

test("--read-only narrows like DISCORD_MCP_READ_ONLY=true, and wins over it", () => {
  for (const value of [undefined, "false", "banana"])
    assert.equal(
      withSelection({ readOnly: true }, { DISCORD_MCP_READ_ONLY: value }, readOnlyMode),
      true,
    );
  assert.deepEqual(names({ readOnly: true }, {}), names({}, { DISCORD_MCP_READ_ONLY: "true" }));
  assert.deepEqual(
    names({ toolsets: "discovery,messages", readOnly: true }, { DISCORD_MCP_READ_ONLY: "false" }),
    names({}, { DISCORD_MCP_TOOLSETS: "discovery,messages", DISCORD_MCP_READ_ONLY: "true" }),
  );
  assert.equal(withSelection({}, { DISCORD_MCP_READ_ONLY: "on" }, readOnlyMode), true);
});

test("an invalid selection names the option or the variable it came from", () => {
  for (const value of ["", " ", ","])
    assert.throws(
      () => names({ toolsets: value }, { DISCORD_MCP_TOOLSETS: "discovery" }),
      /^Error: Invalid --toolsets: unknown toolset\(s\) \(none selected\)\. Known: all, discovery, /,
      JSON.stringify(value),
    );
  assert.throws(
    () => names({ toolsets: "chanels" }, {}),
    /^Error: Invalid --toolsets: unknown toolset\(s\) "chanels"\. Known: all, /,
  );
  assert.throws(
    () => names({}, { DISCORD_MCP_TOOLSETS: "chanels" }),
    /^Error: Invalid DISCORD_MCP_TOOLSETS: unknown toolset\(s\) "chanels"\. Known: all, /,
  );
  const noReadTool = (readOnly: string, toolsets: string) =>
    new RegExp(
      `^Error: ${readOnly} leaves no tool to expose: the toolsets in ${toolsets} \\("channels"\\) have no read-only tool\\.`,
    );
  assert.throws(
    () => names({ toolsets: "channels", readOnly: true }, {}),
    noReadTool("--read-only", "--toolsets"),
  );
  assert.throws(
    () => names({ readOnly: true }, { DISCORD_MCP_TOOLSETS: "channels" }),
    noReadTool("--read-only", "DISCORD_MCP_TOOLSETS"),
  );
  assert.throws(
    () => names({ toolsets: "channels" }, { DISCORD_MCP_READ_ONLY: "true" }),
    noReadTool("DISCORD_MCP_READ_ONLY", "--toolsets"),
  );
});

test("without options, an empty DISCORD_MCP_TOOLSETS still exposes every tool", () => {
  assert.deepEqual(commandLine(), NONE);
  assert.deepEqual(
    names({}, { DISCORD_MCP_TOOLSETS: " " }),
    names({}, { DISCORD_MCP_TOOLSETS: "all" }),
  );
});

/** The parent env minus every DISCORD_ and DOTENV_ variable, with a .env path that does not exist. */
function childEnv(env: Record<string, string>): NodeJS.ProcessEnv {
  const inherited = Object.entries(process.env).filter(([key]) => !/^(DISCORD_|DOTENV_)/.test(key));
  return {
    ...Object.fromEntries(inherited),
    DOTENV_CONFIG_PATH: join(root, ".env.does-not-exist"),
    DISCORD_TOKEN: "placeholder-not-a-real-key",
    ...env,
  };
}

/** Starts src/index.ts with these arguments, as npx starts dist/index.js with what follows the package. */
function start(args: string[], env: Record<string, string> = {}) {
  const child = spawn(process.execPath, ["--import", "tsx", join("src", "index.ts"), ...args], {
    cwd: root,
    env: childEnv(env),
    stdio: "pipe",
  });
  let stdout = "";
  let stderr = "";
  child.stdout.setEncoding("utf8").on("data", (chunk: string) => (stdout += chunk));
  child.stderr.setEncoding("utf8").on("data", (chunk: string) => (stderr += chunk));
  const closed = new Promise<number | null>((resolve) => child.on("close", resolve));
  return { child, closed, stdout: () => stdout, stderr: () => stderr };
}

const line = (message: object) => JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n";

/** The tool names the server lists to a client that speaks protocol 2024-11-05. */
async function listedTools(args: string[], env: Record<string, string> = {}): Promise<string[]> {
  const run = start(args, env);
  try {
    const params = {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "catalog", version: "1.0.0" },
    };
    run.child.stdin.write(line({ id: 1, method: "initialize", params }));
    run.child.stdin.write(line({ method: "notifications/initialized" }));
    run.child.stdin.write(line({ id: 2, method: "tools/list", params: {} }));
    for (let attempt = 0; attempt < 400; attempt++) {
      const reply = run
        .stdout()
        .split("\n")
        .slice(0, -1)
        .map((received) => JSON.parse(received))
        .find((m) => m.id === 2);
      if (reply) return reply.result.tools.map((t: { name: string }) => t.name);
      if (run.child.exitCode !== null) break;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error(`No tools/list reply for ${args.join(" ")}. stderr:\n${run.stderr()}`);
  } finally {
    run.child.kill();
    await run.closed;
  }
}

test(
  "the command line selects the tools a client lists, over the variables",
  { timeout: 60_000 },
  async () => {
    const cases: [string[], Record<string, string>, Selection][] = [
      [[], {}, {}],
      [["--toolsets", "discovery,messages"], {}, { DISCORD_MCP_TOOLSETS: "discovery,messages" }],
      [["--read-only"], {}, { DISCORD_MCP_READ_ONLY: "true" }],
      [
        ["--toolsets", "discovery,messages", "--read-only"],
        {},
        { DISCORD_MCP_TOOLSETS: "discovery,messages", DISCORD_MCP_READ_ONLY: "true" },
      ],
      [
        ["--toolsets=discovery,messages"],
        { DISCORD_MCP_TOOLSETS: "channels", DISCORD_MCP_READ_ONLY: "false" },
        { DISCORD_MCP_TOOLSETS: "discovery,messages" },
      ],
    ];
    await Promise.all(
      cases.map(async ([args, env, same]) =>
        assert.deepEqual(await listedTools(args, env), names({}, same), args.join(" ")),
      ),
    );
  },
);

test(
  "an invalid setting stops the server with one line, before it lists a tool",
  { timeout: 60_000 },
  async () => {
    const cases: [string[], Record<string, string>, string][] = [
      [["--toolsets", "chanels"], {}, 'Invalid --toolsets: unknown toolset(s) "chanels".'],
      [["--toolsets="], {}, "Invalid --toolsets: unknown toolset(s) (none selected)."],
      [
        ["--toolsets", "channels", "--read-only"],
        {},
        '--read-only leaves no tool to expose: the toolsets in --toolsets ("channels")',
      ],
      [[], { DISCORD_MCP_TOOLSETS: "chanels" }, "Invalid DISCORD_MCP_TOOLSETS: unknown toolset(s)"],
      [
        ["--toolsets", "constructor"],
        {},
        'unknown toolset(s) "constructor". Known: all, discovery,',
      ],
      [[], { DISCORD_MCP_CONFIRM: "ask" }, 'Invalid DISCORD_MCP_CONFIRM: "ask".'],
      [["--toolsets", "discovery", "--toolsets", "all"], {}, SUPPORTED],
      [["--foo"], {}, SUPPORTED],
      [["--toolsets", "--read-only"], {}, SUPPORTED],
      [[], { DISCORD_MCP_TRANSPORT: "sse" }, 'Invalid DISCORD_MCP_TRANSPORT: "sse".'],
      [[], { DISCORD_MCP_READ_ONLY: "banana" }, 'Invalid DISCORD_MCP_READ_ONLY: "banana".'],
      [["stdio"], {}, SUPPORTED],
      [
        [],
        { DISCORD_UPLOAD_DIRS: "uploads" },
        'Invalid DISCORD_UPLOAD_DIRS: "uploads" is a relative path.',
      ],
      [
        [],
        {
          DISCORD_MCP_TRANSPORT: "http",
          DISCORD_MCP_HTTP_TOKEN: "a".repeat(64),
          DISCORD_UPLOAD_DIRS: ".",
        },
        'Invalid DISCORD_UPLOAD_DIRS: "." is a relative path.',
      ],
      [[], { DISCORD_UPLOAD_OVER_HTTP: "maybe" }, 'Invalid DISCORD_UPLOAD_OVER_HTTP: "maybe".'],
      [[], { DISCORD_UPLOAD_DIRS: "/" }, 'Invalid DISCORD_UPLOAD_DIRS: "/" is a filesystem root.'],
      [[], { DISCORD_MCP_READ_ONLY: "on\r\noff" }, 'Invalid DISCORD_MCP_READ_ONLY: "on\\r\\noff".'],
      [
        ["--toolsets", "chanels\ndiscord-mcp: fake"],
        {},
        'unknown toolset(s) "chanels\\ndiscord-mcp: fake".',
      ],
    ];
    await Promise.all(
      cases.map(async ([args, env, said]) => {
        const run = start(args, env);
        run.child.stdin.end();
        const what = `${args.join(" ")} ${JSON.stringify(env)}: ${run.stderr()}`;
        assert.equal(await run.closed, 1, what);
        assert.match(run.stderr(), /^discord-mcp: [^\n]+\n$/, what);
        assert.ok(run.stderr().includes(said), what);
        assert.equal(run.stdout(), "");
      }),
    );
  },
);

test(
  "--help prints the usage on stderr and exits 0, before any setting is read",
  { timeout: 60_000 },
  async () => {
    await Promise.all(
      ["--help", "-h"].map(async (flag) => {
        const run = start([flag, "--toolsets", "chanels"], { DISCORD_MCP_READ_ONLY: "banana" });
        run.child.stdin.end();
        assert.equal(await run.closed, 0, run.stderr());
        assert.equal(run.stdout(), "");
        assert.match(run.stderr(), /^Usage: discord-mcp \[options\]$/m);
        for (const text of [
          "--toolsets <list>",
          "DISCORD_MCP_TOOLSETS",
          "--read-only",
          "DISCORD_MCP_READ_ONLY",
        ])
          assert.ok(run.stderr().includes(text), text);
      }),
    );
  },
);

test("--no-guild-members drops the Server Members intent, whatever the variable holds", async () => {
  const probe = `require("./src/argv.ts");
const { discord } = require("./src/client.ts");
console.log(JSON.stringify(discord.options.intents.toArray()));
process.exit(0);`;
  const intents = async (args: string[], guildMembers: string): Promise<string[]> => {
    const child = spawn(
      process.execPath,
      ["--import", "tsx", "-e", probe, "--", "discord-mcp", ...args],
      {
        cwd: root,
        env: { ...process.env, DISCORD_TOKEN: "", DISCORD_GUILD_MEMBERS: guildMembers },
      },
    );
    let out = "";
    for await (const chunk of child.stdout) out += chunk;
    return JSON.parse(out);
  };
  assert.ok((await intents([], "true")).includes("GuildMembers"));
  const without = await intents([], "false");
  assert.ok(!without.includes("GuildMembers"));
  assert.deepEqual(await intents(["--no-guild-members"], "true"), without);
});
