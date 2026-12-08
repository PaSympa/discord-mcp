import { test, mock, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  constants,
  mkdirSync,
  mkdtempSync,
  promises as fsp,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  truncateSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, parse } from "node:path";
import { MAX_UPLOAD_BYTES, toFiles } from "../src/attachments.js";
import { SettingError } from "../src/cli.js";
import {
  checkUploadSettings,
  readUploadFile,
  uploadDirs,
  uploadsOverHttp,
} from "../src/uploads.js";

/** Under os.tmpdir(), itself behind a link on macOS: the checks must hold through one. */
const root = mkdtempSync(join(tmpdir(), "discord-mcp-uploads-"));
const up = join(root, "up");
const sibling = join(root, "up-other");
const outside = join(root, "outside");
for (const dir of [up, sibling, outside, join(up, "sub")]) mkdirSync(dir);
const inside = join(up, "inside.txt");
writeFileSync(inside, "inside");
writeFileSync(join(sibling, "secret.txt"), "sibling secret");
const secret = join(outside, "secret.txt");
writeFileSync(secret, "outside secret");
symlinkSync(secret, join(up, "link-out.txt"));
symlinkSync(inside, join(up, "link-in.txt"));
symlinkSync(outside, join(up, "dirlink"));
/** A listed directory that is itself a link, built here so that Linux runs it too. */
const linkedUp = join(root, "linked-up");
symlinkSync(up, linkedUp);
after(() => rmSync(root, { recursive: true, force: true }));
afterEach(() => mock.restoreAll());

/** chmod 000 cannot stop root, and Windows has no such mode. */
const canLockFiles = process.platform !== "win32" && process.getuid?.() !== 0;

const KEYS = ["DISCORD_UPLOAD_DIRS", "DISCORD_UPLOAD_OVER_HTTP", "DISCORD_MCP_TRANSPORT"] as const;
type Env = Partial<Record<(typeof KEYS)[number], string>>;

/** Runs fn with exactly these upload variables, then restores them. */
async function withEnv<T>(env: Env, fn: () => Promise<T> | T): Promise<T> {
  const saved = KEYS.map((key) => [key, process.env[key]] as const);
  const apply = (key: string, value: string | undefined) => {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  };
  try {
    for (const key of KEYS) apply(key, env[key]);
    return await fn();
  } finally {
    for (const [key, value] of saved) apply(key, value);
  }
}

const UP: Env = { DISCORD_UPLOAD_DIRS: up };
const refusal = (path: string) => `"${path}" is not a file inside DISCORD_UPLOAD_DIRS.`;

/** Counts the calls that touch the disk, through the module object uploads.ts calls. */
function diskCalls(): () => number {
  const spies = (["realpath", "stat", "lstat", "open", "readFile", "access"] as const).map((name) =>
    mock.method(fsp, name),
  );
  return () => spies.reduce((sum, spy) => sum + spy.mock.callCount(), 0);
}

const refusedWith = (path: string, message: string) =>
  assert.rejects(readUploadFile(path, MAX_UPLOAD_BYTES), (err: Error) => {
    assert.equal(err.message, message, path);
    return true;
  });

test("DISCORD_UPLOAD_DIRS lists absolute directories separated like PATH, and refuses a relative one", async () => {
  await withEnv({}, () => assert.deepEqual(uploadDirs(), []));
  await withEnv({ DISCORD_UPLOAD_DIRS: " " }, () => assert.deepEqual(uploadDirs(), []));
  await withEnv({ DISCORD_UPLOAD_DIRS: `${up}/${delimiter} ${sibling} ${delimiter}` }, () =>
    assert.deepEqual(uploadDirs(), [up, sibling]),
  );
  for (const entry of ["uploads", ".", "./up", "~/uploads"])
    await withEnv({ DISCORD_UPLOAD_DIRS: `${up}${delimiter}${entry}` }, () => {
      assert.throws(uploadDirs, (err: Error) => {
        assert.ok(err instanceof SettingError, entry);
        assert.equal(
          err.message,
          `Invalid DISCORD_UPLOAD_DIRS: "${entry}" is a relative path. List absolute directories, separated by "${delimiter}".`,
        );
        return true;
      });
      assert.throws(checkUploadSettings, SettingError);
    });
  for (const entry of process.platform === "win32" ? ["C:\\", "C:\\.."] : ["/", "//", "/.."])
    await withEnv({ DISCORD_UPLOAD_DIRS: `${up}${delimiter}${entry}` }, () =>
      assert.throws(uploadDirs, (err: Error) => {
        assert.ok(err instanceof SettingError, entry);
        assert.equal(
          err.message,
          `Invalid DISCORD_UPLOAD_DIRS: "${entry}" is a filesystem root. List the folders to share, not a whole disk.`,
        );
        return true;
      }),
    );
});

test("DISCORD_UPLOAD_OVER_HTTP is off unless set, and an invalid value is a startup error", async () => {
  await withEnv({}, () => assert.equal(uploadsOverHttp(), false));
  for (const value of ["true", "1", "yes", " ON "])
    await withEnv({ DISCORD_UPLOAD_OVER_HTTP: value }, () => assert.equal(uploadsOverHttp(), true));
  for (const value of ["false", "0", "no", "off", ""])
    await withEnv({ DISCORD_UPLOAD_OVER_HTTP: value }, () =>
      assert.equal(uploadsOverHttp(), false),
    );
  await withEnv({ DISCORD_UPLOAD_OVER_HTTP: "maybe" }, () => {
    assert.throws(
      uploadsOverHttp,
      (err: Error) =>
        err instanceof SettingError &&
        err.message.startsWith('Invalid DISCORD_UPLOAD_OVER_HTTP: "maybe". Accepted: true,'),
    );
    assert.throws(checkUploadSettings, SettingError);
  });
});

test("with DISCORD_UPLOAD_DIRS unset, a path is refused before any disk access", async () => {
  const calls = diskCalls();
  for (const env of [{}, { DISCORD_UPLOAD_DIRS: "" }])
    await withEnv(env, () =>
      refusedWith(
        inside,
        "Local files are off: set DISCORD_UPLOAD_DIRS to the absolute directories the server may attach files from, or send the file as base64 data.",
      ),
    );
  assert.equal(calls(), 0);
});

test("a file inside a listed directory is read whole, through a link that stays inside too", async () => {
  await withEnv(UP, async () => {
    assert.equal((await readUploadFile(inside, MAX_UPLOAD_BYTES)).toString(), "inside");
    const linked = await readUploadFile(join(up, "link-in.txt"), MAX_UPLOAD_BYTES);
    assert.equal(linked.toString(), "inside");
    assert.equal(
      (await readUploadFile(join(up, "sub", "..", "inside.txt"), 6)).toString(),
      "inside",
    );
  });
});

test("outside paths get the one refusal whether they exist or not, before any disk access", async () => {
  const paths = [
    secret,
    join(outside, "missing.txt"),
    outside,
    join(sibling, "secret.txt"),
    join(up, "..", "up-other", "secret.txt"),
    join(up, "..", "outside", "secret.txt"),
    up,
    `${up}/`,
    root,
  ];
  const long = join(outside, "a".repeat(300));
  const emoji = join(outside, "\u{1F600}".repeat(300));
  const calls = diskCalls();
  await withEnv(UP, async () => {
    for (const path of paths) await refusedWith(path, refusal(path));
    await refusedWith(long, refusal(`${long.slice(0, 200)}...`));
    await assert.rejects(readUploadFile(emoji, MAX_UPLOAD_BYTES), (err: Error) => {
      assert.equal(err.message, refusal(`${[...emoji].slice(0, 200).join("")}...`));
      assert.ok(err.message.isWellFormed(), "no surrogate pair is split");
      return true;
    });
  });
  assert.equal(calls(), 0, "an outside path must never reach the filesystem");
});

test("inside a listed directory, missing, a directory, a FIFO and links out get the same refusal", async () => {
  const paths = [
    join(up, "missing.txt"),
    join(up, "sub"),
    join(up, "link-out.txt"),
    join(up, "dirlink", "secret.txt"),
  ];
  if (process.platform !== "win32") {
    const fifo = join(up, "fifo");
    execFileSync("mkfifo", [fifo]);
    paths.push(fifo);
  }
  await withEnv(UP, async () => {
    for (const path of paths) await refusedWith(path, refusal(path));
  });
});

test(
  "a file or a folder the server cannot read gets the same refusal",
  { skip: !canLockFiles },
  async () => {
    const lockedFile = join(up, "locked.txt");
    const lockedDir = join(up, "locked-dir");
    writeFileSync(lockedFile, "locked");
    mkdirSync(lockedDir);
    writeFileSync(join(lockedDir, "a.txt"), "locked");
    chmodSync(lockedFile, 0o000);
    chmodSync(lockedDir, 0o000);
    try {
      await withEnv(UP, async () => {
        for (const path of [lockedFile, join(lockedDir, "a.txt")])
          await refusedWith(path, refusal(path));
      });
    } finally {
      chmodSync(lockedFile, 0o644);
      chmodSync(lockedDir, 0o755);
    }
  },
);

test("an empty file is refused, as empty base64 data is", async () => {
  const empty = join(up, "empty.txt");
  writeFileSync(empty, "");
  await withEnv(UP, () => refusedWith(empty, `"${empty}" is empty: attach a file with content.`));
});

test("a listed directory behind a link takes paths spelled through that link only", async () => {
  await withEnv({ DISCORD_UPLOAD_DIRS: linkedUp }, async () => {
    const data = await readUploadFile(join(linkedUp, "inside.txt"), MAX_UPLOAD_BYTES);
    assert.equal(data.toString(), "inside");
    for (const path of [
      inside,
      join(linkedUp, "link-out.txt"),
      join(linkedUp, "dirlink", "secret.txt"),
    ])
      await refusedWith(path, refusal(path));
  });
});

test("a listed directory that does not exist is named, and the other directories keep working", async () => {
  const missing = join(root, "not-created");
  const notDir = join(outside, "secret.txt");
  await withEnv({ DISCORD_UPLOAD_DIRS: [missing, notDir, up].join(delimiter) }, async () => {
    for (const dir of [missing, notDir])
      await refusedWith(
        join(dir, "a.txt"),
        `DISCORD_UPLOAD_DIRS lists "${dir}", which is not an existing directory.`,
      );
    assert.equal((await readUploadFile(inside, MAX_UPLOAD_BYTES)).toString(), "inside");
  });
});

test("a listed directory that is a link to the filesystem root is refused by name", async () => {
  const toRoot = join(root, "to-root");
  symlinkSync(parse(root).root, toRoot);
  await withEnv({ DISCORD_UPLOAD_DIRS: [toRoot, up].join(delimiter) }, async () => {
    await refusedWith(
      join(toRoot, "etc", "hosts"),
      `DISCORD_UPLOAD_DIRS lists "${toRoot}", which leads to the filesystem root. List the folders to share, not a whole disk.`,
    );
    assert.equal((await readUploadFile(inside, MAX_UPLOAD_BYTES)).toString(), "inside");
  });
});

test(
  "the file is opened without following a link",
  { skip: process.platform === "win32" },
  async () => {
    const open = fsp.open;
    const flags: number[] = [];
    mock.method(fsp, "open", async (path: string, flag: number) => {
      flags.push(flag);
      return open(path, flag);
    });
    await withEnv(UP, () => readUploadFile(inside, MAX_UPLOAD_BYTES));
    assert.equal(flags.length, 1);
    assert.ok(flags[0] & constants.O_NOFOLLOW, "O_NOFOLLOW");
    assert.ok(flags[0] & constants.O_NONBLOCK, "O_NONBLOCK");
  },
);

test("a failed close keeps the result: the bytes read, or the refusal", async () => {
  const open = fsp.open;
  let failed = 0;
  mock.method(fsp, "open", async (path: string, flag: number) => {
    const handle = await open(path, flag);
    const close = handle.close.bind(handle);
    handle.close = async () => {
      await close();
      failed++;
      throw new Error("EBADF: bad file descriptor, close");
    };
    return handle;
  });
  await withEnv(UP, async () => {
    assert.equal((await readUploadFile(inside, MAX_UPLOAD_BYTES)).toString(), "inside");
    await refusedWith(join(up, "sub"), refusal(join(up, "sub")));
  });
  assert.equal(failed, 2, "both calls closed a handle that failed to close");
});

test("a file link swapped in after realpath is refused", async () => {
  const file = join(up, "swapped-before-open.txt");
  writeFileSync(file, "inside");
  const realpath = fsp.realpath;
  let swapped = false;
  mock.method(fsp, "realpath", async (path: string) => {
    const real = await realpath(path);
    if (path === file && !swapped) {
      swapped = true;
      renameSync(file, `${file}.moved`);
      symlinkSync(secret, file);
    }
    return real;
  });
  await withEnv(UP, () => refusedWith(file, refusal(file)));
  assert.ok(swapped);
});

test("a parent folder swapped for a link between realpath and open is caught once opened", async () => {
  const race = join(up, "race");
  const outsideRace = join(outside, "race");
  mkdirSync(race);
  mkdirSync(outsideRace);
  const file = join(race, "file.txt");
  writeFileSync(file, "inside");
  writeFileSync(join(outsideRace, "file.txt"), "outside secret");
  const realpath = fsp.realpath;
  let swapped = false;
  mock.method(fsp, "realpath", async (path: string) => {
    const real = await realpath(path);
    if (path === file && !swapped) {
      swapped = true;
      renameSync(race, `${race}-moved`);
      symlinkSync(outsideRace, race);
    }
    return real;
  });
  await withEnv(UP, () => refusedWith(file, refusal(file)));
  assert.ok(swapped);
  assert.equal(await fsp.readFile(file, "utf8"), "outside secret", "the swap happened");
});

test("a parent folder swapped back before the post-open check still fails it on the file's identity", async () => {
  const race = join(up, "race-back");
  const outsideRace = join(outside, "race-back");
  mkdirSync(race);
  mkdirSync(outsideRace);
  const file = join(race, "file.txt");
  writeFileSync(file, "inside");
  writeFileSync(join(outsideRace, "file.txt"), "outside secret");
  const realFile = realpathSync(file);
  const realpath = fsp.realpath;
  let step = 0;
  mock.method(fsp, "realpath", async (path: string) => {
    if (step === 1 && path === realFile) {
      step = 2;
      unlinkSync(race);
      renameSync(`${race}-moved`, race);
    }
    const real = await realpath(path);
    if (step === 0 && path === file) {
      step = 1;
      renameSync(race, `${race}-moved`);
      symlinkSync(outsideRace, race);
    }
    return real;
  });
  await withEnv(UP, () => refusedWith(file, refusal(file)));
  assert.equal(step, 2, "swapped out, then back");
});

test("a file swapped once opened cannot leak: the descriptor's own file is refused or read", async () => {
  const afterOpen = join(up, "swapped-after-open.txt");
  writeFileSync(afterOpen, "inside");
  const open = fsp.open;
  mock.method(fsp, "open", async (path: string, flags: number) => {
    const handle = await open(path, flags);
    renameSync(afterOpen, `${afterOpen}.moved`);
    symlinkSync(secret, afterOpen);
    return handle;
  });
  await withEnv(UP, () => refusedWith(afterOpen, refusal(afterOpen)));
  mock.restoreAll();

  const duringRead = join(up, "swapped-during-read.txt");
  writeFileSync(duringRead, "inside");
  const handle = await fsp.open(inside);
  const proto = Object.getPrototypeOf(handle);
  await handle.close();
  const read = proto.read;
  let swapped = false;
  mock.method(proto, "read", function (this: unknown, ...args: unknown[]) {
    if (!swapped) {
      swapped = true;
      renameSync(duringRead, `${duringRead}.moved`);
      symlinkSync(secret, duringRead);
    }
    return read.apply(this, args);
  });
  const data = await withEnv(UP, () => readUploadFile(duringRead, MAX_UPLOAD_BYTES));
  assert.ok(swapped);
  assert.ok(Buffer.isBuffer(data));
  assert.equal(data.toString(), "inside");
  assert.equal(await fsp.readFile(duringRead, "utf8"), "outside secret", "the swap happened");
});

test("a file over what is left of the budget is refused before a byte is read", async () => {
  const big = join(up, "big.bin");
  writeFileSync(big, "");
  truncateSync(big, MAX_UPLOAD_BYTES + 1);
  const handle = await fsp.open(inside);
  const read = mock.method(Object.getPrototypeOf(handle), "read");
  await handle.close();
  await withEnv(UP, async () => {
    await refusedWith(
      big,
      `"${big}" holds ${MAX_UPLOAD_BYTES + 1} bytes, more than the ${MAX_UPLOAD_BYTES} left for the files of this call, which hold just under 1 MiB together.`,
    );
    assert.equal(read.mock.callCount(), 0, "nothing may be read");
    truncateSync(big, MAX_UPLOAD_BYTES);
    assert.equal((await readUploadFile(big, MAX_UPLOAD_BYTES)).length, MAX_UPLOAD_BYTES);
  });
});

test("base64 files and local files share one budget of just under 1 MiB", async () => {
  const base64 = { data: Buffer.alloc(1000, 1).toString("base64"), filename: "a.bin" };
  const rest = join(up, "rest.bin");
  writeFileSync(rest, Buffer.alloc(MAX_UPLOAD_BYTES - 1000));
  const half = join(up, "half.bin");
  writeFileSync(half, Buffer.alloc((MAX_UPLOAD_BYTES - 1) / 2));
  await withEnv(UP, async () => {
    const files = await toFiles([base64, { path: rest }]);
    assert.deepEqual(
      files?.map((f) => (f.attachment as Buffer).length),
      [1000, MAX_UPLOAD_BYTES - 1000],
    );
    await assert.rejects(
      toFiles([base64, { path: rest }, { data: "AA==", filename: "b.bin" }]),
      new RegExp(`more than the ${MAX_UPLOAD_BYTES - 1001} left`),
    );
    await assert.rejects(
      toFiles([{ path: half }, { path: half }, { path: inside }]),
      /"[^"]+inside\.txt" holds 6 bytes, more than the 1 left/,
    );
  });
});

test("over HTTP, local files are refused unless DISCORD_UPLOAD_OVER_HTTP is true, and base64 still works", async () => {
  const http: Env = { ...UP, DISCORD_MCP_TRANSPORT: "http" };
  const calls = diskCalls();
  await withEnv(http, () =>
    refusedWith(
      inside,
      "Local files are refused over HTTP unless DISCORD_UPLOAD_OVER_HTTP is true: send the file as base64 data.",
    ),
  );
  await withEnv({ ...http, DISCORD_UPLOAD_OVER_HTTP: "false" }, () =>
    assert.rejects(readUploadFile(inside, MAX_UPLOAD_BYTES), /refused over HTTP/),
  );
  assert.equal(calls(), 0);
  await withEnv({ DISCORD_MCP_TRANSPORT: "http" }, async () => {
    const files = await toFiles([{ data: "aGk=", filename: "a.txt" }]);
    assert.equal((files?.[0].attachment as Buffer).toString(), "hi");
  });
  await withEnv({ ...http, DISCORD_UPLOAD_OVER_HTTP: "true" }, async () =>
    assert.equal((await readUploadFile(inside, MAX_UPLOAD_BYTES)).toString(), "inside"),
  );
});

test("a local file takes its own name by default, or the filename, alt text and spoiler given", async () => {
  const spoiled = join(up, "SPOILER_shown.txt");
  writeFileSync(spoiled, "x");
  await withEnv(UP, async () => {
    const files = await toFiles([
      { path: inside },
      { path: join(up, "link-in.txt") },
      { path: `${inside}/.` },
      { path: `${inside}/x/..` },
      { path: inside, filename: "renamed.md", description: "Alt text", spoiler: true },
      { path: spoiled, spoiler: false },
    ]);
    assert.deepEqual(
      files?.map((f) => [f.name, f.description, f.spoiler, (f.attachment as Buffer).toString()]),
      [
        ["inside.txt", null, false, "inside"],
        ["link-in.txt", null, false, "inside"],
        ["inside.txt", null, false, "inside"],
        ["inside.txt", null, false, "inside"],
        ["SPOILER_renamed.md", "Alt text", true, "inside"],
        ["shown.txt", null, false, "x"],
      ],
    );
  });
});
