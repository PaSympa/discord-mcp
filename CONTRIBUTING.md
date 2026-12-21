# Contributing

Thanks for your interest in contributing to discord-mcp!

## Adding a New Tool

1. Create a new file in `src/tools/` (e.g. `myfeature.ts`)
2. Build it with `defineTool` entries assembled by `defineModule([...])`, and default-export the result
3. Add it to `allToolsets` in `src/tools/index.ts`; the key becomes its `DISCORD_MCP_TOOLSETS` name
4. Update `README.md` (tool tables, counts, toolset list)
5. For a new toolset, also give it a `label` and a `blurb` in `site/content.json`, or the site build fails, and add its name to the `DISCORD_MCP_TOOLSETS` description of both packages in `server.json`. `npm test` checks both

### Tool Module Structure

```typescript
import { z } from "zod";
import { discord } from "../client.js";
import {
  defineTool,
  defineModule,
  guildId,
  snowflake,
  intIn,
  httpUrl,
  structured,
} from "./define.js";

const tools = [
  defineTool({
    name: "discord_my_tool",
    description:
      "One clear action sentence. Then: when to use it vs. similar tools, required Discord permissions, any side effects or destructive/irreversible behavior, and what it returns.",
    annotations: {
      title: "My tool",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    schema: z.object({
      guild_id: guildId,
      limit: intIn(1, 100).default(25).describe("How many entries to return (1–100). Default 25."),
    }),
    outputSchema: z.object({ items: z.array(z.object({ id: z.string() })) }),
    handle: async ({ guild_id, limit }) => {
      const guild = await discord.guilds.fetch(guild_id);
      // ... tool logic: args arrive validated and typed
      return structured({ items: [] });
    },
  }),
];

export default defineModule(tools);
```

### Conventions

- The zod `schema` is the single source of truth: it derives the advertised `inputSchema` and validates args before `handle` runs: no manual validation, no `as` casts
- Reuse the shared fields from `define.ts`: `snowflake`, `guildId` (enforces `DISCORD_ALLOWED_GUILDS`), `intIn(min, max)` for bounded integers, `textUpTo(max)` for bounded text (not `z.string().max(n)`, which zod 4.3 counts in UTF-16 units), `messageText` for a message's text (2000 characters), `httpUrl` for http(s)-only URLs; embed inputs come from `embedFieldsShape` in `src/embeds.ts`
- Resolve channels through `getTextChannel` / `getGuildChannel` / `fetchChannelChecked` from `client.ts`, never `discord.channels.fetch` directly, so the guild allow-list stays enforced centrally
- Read tools declare an `outputSchema` (object root: wrap arrays as `{ items: [...] }`) and return via `structured(data)`, which emits matching text + `structuredContent`
- Success messages start with `✅`; tool names are prefixed with `discord_`

### Tool definition quality

Every tool definition must carry its weight: directory scanners (e.g. Glama) score the
_lowest_-quality tool heavily, so one thin definition drags the whole server's grade down.

- **Description**: action statement + when to use it vs. similar tools + required Discord
  permissions + side effects / destructive behavior + what it returns.
- **Cross references**: every tool a description names must name that tool back and say when
  to use it. A tool with no neighbor to confuse it with goes on the short list in
  `test/registry.test.ts`, which checks both rules.
- **`annotations`**: set the MCP hints: `readOnlyHint` (true for pure reads), `destructiveHint`
  (true for delete/ban/prune and for any write that can lose state no tool can restore),
  `idempotentHint` (true when repeating the same call has no additional effect, even when the
  repeat fails because the target is already gone or already in that state; the MCP spec:
  "calling the tool repeatedly with the same arguments will have no additional effect on its
  environment"), and `openWorldHint: true` (every tool calls the Discord API). Add a short
  `title`.
- **`longResult`**: set it to `true` on a tool whose normal result can pass 50,000 characters. Claude
  Code then keeps the result in the conversation instead of a file.
- **Parameters**: give every schema field a `.describe()` with its format and constraints
  (e.g. snowflake, value range, defaults). When the same fields repeat across tools, extract
  them into a shared shape and spread it (see `embedFieldsShape` in `src/embeds.ts`).

## Development

```bash
npm install
npm run build
npm run dev       # build + run
npm run bundle    # after a build: packs discord-mcp.mcpb for Claude Desktop
npm run site      # after a build: renders the docs site into _site/
```

CI runs `npm run lint`, `npm run format:check`, `npm run build` and `npm test` on Node 22, 24 and 26, the version the Docker image runs. Run them before opening a pull request.

The docs site at https://pasympa.github.io/discord-mcp/ is generated from `README.md`, `site/content.json` and the tool definitions. `.github/workflows/pages.yml` rebuilds and deploys it on every push to `main`, so a merged change to the README or a tool shows up there without a release.

## Translations

`README.md`, `CONTRIBUTING.md`, `SECURITY.md` and `plugin/README.md` are the English source. The Vietnamese and French translations of the first three are in `docs/vi/` and `docs/fr/`, and `plugin/README.vi.md` and `plugin/README.fr.md` translate the plugin README. Each translation names, at the top, the version of the English text it was translated from. The docs site reads `README.md` only. A pull request that changes the English docs does not have to update a translation.

Where the two differ, the English text wins.

## Pull Requests

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Build and test your changes
4. Commit with a descriptive message (e.g. `feat: add my-tool`)
5. Open a pull request against `main`

## Releasing (maintainers)

Versions live in five files and must always agree: `package.json`, `package-lock.json`, `server.json` (the MCP Registry manifest), `manifest.json` (the Claude Desktop bundle manifest) and `plugin/.claude-plugin/plugin.json` (the Claude Code plugin, which also pins the npm version it runs). Never edit them by hand. `main` only accepts pull requests, so the flow is:

```bash
git switch -c release/x.y.z main   # from an up-to-date main
npm version patch                  # or minor / major
git push -u origin release/x.y.z
```

`npm version` bumps all five files (`server.json`, `manifest.json` and `plugin.json` via the `version` lifecycle script in `scripts/sync-version.js`), commits, and creates the `vX.Y.Z` tag locally. Make sure `CHANGELOG.md` has an entry for the new version (commit it on the branch if not).

Open a PR with the `release` label, which `.github/release.yml` leaves out of the generated release notes, and **merge it with a merge commit** (not squash or rebase: the tagged commit must end up in `main`'s history). The plugin on `main` then pins a version npm does not have yet, so its installs fail until the release publishes it. Push the tag right away:

```bash
git push origin vX.Y.Z
```

The tag triggers `.github/workflows/release.yml`, which does everything else automatically:

1. Builds the Claude Desktop bundle, `discord-mcp.mcpb`, with `npm run bundle`, then starts it once with `scripts/check-bundle.mjs`. A broken bundle stops the release before anything is published
2. Fails fast if the tag does not match `package.json`, `server.json`, `manifest.json`, `plugin.json` and the npm version the plugin runs
3. Lints, builds, tests, then publishes to npm through trusted publishing (GitHub OIDC). No npm token is stored: the trusted publisher on npmjs.com must name `release.yml`
4. Pushes the Docker images
5. Creates the GitHub Release and attaches `discord-mcp.mcpb` to it
6. Publishes to the official MCP Registry via GitHub OIDC (no secret needed). The registry pulls the tagged Docker image to validate the `server.json` OCI entry. The bundle entry is added at this step only: `scripts/registry-mcpb.mjs` downloads the public release asset and records its sha256. The committed `server.json` never lists it. The [GitHub MCP Registry](https://github.com/mcp) is curated: a new server is requested once in [github/github-mcp-server#1257](https://github.com/github/github-mcp-server/discussions/1257), then later versions sync from the official registry
7. Fast-forwards the `stable` branch to the tagged commit, once npm, Docker Hub and the GitHub Release have the version. A prerelease tag, such as `v2.8.0-rc.1`, leaves `stable` where it is

If a job fails, resume the run with `gh run rerun <run-id> --failed`. Once npm has the version, "Re-run all jobs" stops at `npm publish`, which refuses to publish it twice. A full rerun also builds a new bundle with another sha256, since the zip records the build time. The release keeps the first asset (`overwrite_files: false`), and the registry step hashes that public file.

The Docker MCP Catalog builds the server from `stable` and follows its head, so `stable` must only point at a released commit. The `advance-stable` job moves it with a plain push, which only fast-forwards. It changes nothing when `stable` is already on the tag, and it fails rather than move `stable` back, as on a rerun of an older release. GitHub may also refuse the push when the release changes a file in `.github/workflows/`, since the workflow token has no `workflows` permission. A failure of this job leaves the run green. Its `stable not moved` warning gives the reason and the command to run by hand:

```bash
git push origin 'vX.Y.Z^{commit}:refs/heads/stable'
```

Pull requests that touch the bundle inputs run `.github/workflows/bundle.yml`. It builds the bundle, starts it, validates its manifest and the `server.json` entry, and uploads `discord-mcp.mcpb` as an artifact to install by hand. `mcp-publisher validate` checks the entry's shape only. The registry sends its HEAD request to the asset URL during `publish`, so the release must be public by then.

No manual `npm publish`: local publishes are blocked by npm's 2FA policy anyway.
