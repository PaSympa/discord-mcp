/**
 * Local files for the attachments of the send tools. Off unless DISCORD_UPLOAD_DIRS lists the
 * directories they may come from: a tool call must not post any file the server can read,
 * such as `.env` or an SSH key, to Discord.
 */
import { constants } from "node:fs";
import { open, realpath, stat, type FileHandle } from "node:fs/promises";
import { delimiter, isAbsolute, relative, resolve, sep } from "node:path";
import { SettingError, parseSwitch, selectTransport } from "./cli.js";

/**
 * The DISCORD_UPLOAD_DIRS directories, normalized. Entries are separated like PATH, by `:`
 * or by `;` on Windows, since a comma is legal in a path.
 * @throws {SettingError} On a relative entry: it would resolve against the directory the
 * client starts the server in, `.env` included.
 */
export function uploadDirs(): string[] {
  const dirs = (process.env.DISCORD_UPLOAD_DIRS ?? "")
    .split(delimiter)
    .map((dir) => dir.trim())
    .filter(Boolean);
  const relativeDir = dirs.find((dir) => !isAbsolute(dir));
  if (relativeDir !== undefined)
    throw new SettingError(
      `Invalid DISCORD_UPLOAD_DIRS: "${relativeDir}" is a relative path. List absolute directories, separated by "${delimiter}".`,
    );
  return dirs.map((dir) => resolve(dir));
}

/** DISCORD_UPLOAD_OVER_HTTP: whether HTTP clients may attach local files. Off when unset. */
export function uploadsOverHttp(): boolean {
  return parseSwitch("DISCORD_UPLOAD_OVER_HTTP", process.env.DISCORD_UPLOAD_OVER_HTTP, false);
}

/** @throws {SettingError} If either upload setting is invalid. */
export function checkUploadSettings(): void {
  uploadDirs();
  uploadsOverHttp();
}

/** True when `path` lies strictly below `dir`: `/up-other/a` is not below `/up`. */
function isBelow(dir: string, path: string): boolean {
  const rel = relative(dir, path);
  return rel !== "" && rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
}

async function realDir(dir: string): Promise<string> {
  const real = await realpath(dir).catch(() => undefined);
  if (real && (await stat(real).catch(() => undefined))?.isDirectory()) return real;
  throw new Error(`DISCORD_UPLOAD_DIRS lists "${dir}", which is not an existing directory.`);
}

/** Missing, outside, a directory or a link out: one answer, so a caller cannot map the disk. */
const notInside = (path: string) =>
  new Error(`"${path}" is not a file inside DISCORD_UPLOAD_DIRS.`);

/** O_NONBLOCK: opening a FIFO must not wait for a writer. */
const OPEN_FLAGS = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;

/** Reads `size` bytes from the start of the file, fewer if it shrank since its fstat. */
async function readUpTo(handle: FileHandle, size: number): Promise<Buffer> {
  const data = Buffer.alloc(size);
  let length = 0;
  while (length < size) {
    const { bytesRead } = await handle.read(data, length, size - length, length);
    if (bytesRead === 0) break;
    length += bytesRead;
  }
  return data.subarray(0, length);
}

/**
 * Reads the local file at the absolute `path`, at most `budget` bytes. The path is checked
 * as written before anything touches the disk, then again once links are resolved. The
 * file is then opened without following a link and only read through that descriptor, so
 * a file swapped after the check is not the one sent.
 * @throws {Error} If local files are off, or refused over HTTP; if a listed directory that
 * holds the path does not exist; if the file is over `budget`; otherwise with the one
 * refusal of {@link notInside}.
 */
export async function readUploadFile(path: string, budget: number): Promise<Buffer> {
  const dirs = uploadDirs();
  if (dirs.length === 0)
    throw new Error(
      "Local files are off: set DISCORD_UPLOAD_DIRS to the absolute directories the server may attach files from, or send the file as base64 data.",
    );
  if (selectTransport() === "http" && !uploadsOverHttp())
    throw new Error(
      "Local files are refused over HTTP unless DISCORD_UPLOAD_OVER_HTTP is true: send the file as base64 data.",
    );
  const absolute = resolve(path);
  const holders = dirs.filter((dir) => isBelow(dir, absolute));
  if (holders.length === 0) throw notInside(path);
  const realDirs = await Promise.all(holders.map(realDir));

  const real = await realpath(absolute).catch(() => undefined);
  if (!real || !realDirs.some((dir) => isBelow(dir, real))) throw notInside(path);
  const handle = await open(real, OPEN_FLAGS).catch(() => undefined);
  if (!handle) throw notInside(path);
  try {
    const info = await handle.stat().catch(() => undefined);
    if (!info?.isFile()) throw notInside(path);
    if (info.size > budget)
      throw new Error(
        `"${path}" holds ${info.size} bytes, more than the ${budget} left for the files of this call, which hold just under 1 MiB together.`,
      );
    return await readUpTo(handle, info.size).catch(() => {
      throw notInside(path);
    });
  } finally {
    await handle.close();
  }
}
