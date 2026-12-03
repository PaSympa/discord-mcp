<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.png">
  <img alt="discord-mcp: let your AI assistant run your Discord server" src=".github/assets/banner-light.png" width="100%">
</picture>

[![npm](https://img.shields.io/npm/v/@pasympa/discord-mcp)](https://www.npmjs.com/package/@pasympa/discord-mcp)
[![npm downloads](https://img.shields.io/npm/dm/@pasympa/discord-mcp)](https://www.npmjs.com/package/@pasympa/discord-mcp)
[![Docs](https://img.shields.io/badge/docs-pasympa.github.io-5865F2)](https://pasympa.github.io/discord-mcp/)
[![License](https://img.shields.io/github/license/PaSympa/discord-mcp)](LICENSE)
[![discord-mcp MCP server](https://glama.ai/mcp/servers/PaSympa/discord-mcp/badges/score.svg)](https://glama.ai/mcp/servers/PaSympa/discord-mcp)

[![Install in VS Code](.github/assets/install-vscode.svg)](https://vscode.dev/redirect/mcp/install?name=discord&inputs=%5B%7B%22type%22%3A%22promptString%22%2C%22id%22%3A%22discord_token%22%2C%22description%22%3A%22Discord%20bot%20token%22%2C%22password%22%3Atrue%7D%5D&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40pasympa%2Fdiscord-mcp%22%5D%2C%22env%22%3A%7B%22DISCORD_TOKEN%22%3A%22%24%7Binput%3Adiscord_token%7D%22%7D%7D)
[![Install in VS Code Insiders](.github/assets/install-vscode-insiders.svg)](https://insiders.vscode.dev/redirect/mcp/install?name=discord&inputs=%5B%7B%22type%22%3A%22promptString%22%2C%22id%22%3A%22discord_token%22%2C%22description%22%3A%22Discord%20bot%20token%22%2C%22password%22%3Atrue%7D%5D&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40pasympa%2Fdiscord-mcp%22%5D%2C%22env%22%3A%7B%22DISCORD_TOKEN%22%3A%22%24%7Binput%3Adiscord_token%7D%22%7D%7D&quality=insiders)
[![Install in Cursor](.github/assets/install-cursor.svg)](https://cursor.com/install-mcp?name=discord&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBwYXN5bXBhL2Rpc2NvcmQtbWNwIl0sImVudiI6eyJESVNDT1JEX1RPS0VOIjoiWU9VUl9CT1RfVE9LRU4ifX0%3D)
[![Install in Claude Desktop](.github/assets/install-claude-desktop.svg)](https://github.com/PaSympa/discord-mcp/releases/latest/download/discord-mcp.mcpb)

</div>

**discord-mcp** connects Claude, Codex, Cursor, VS Code and any other MCP client to your Discord server through your own bot. Ask in plain language: your assistant reads channels, answers, moderates, and manages roles, channels, forums and events, with 108 tools behind it.

## See it in action

<p align="center">
  <a href="https://pasympa.github.io/discord-mcp/assets/demo-full.mp4"><img src=".github/assets/demo.webp" alt="Claude Code previews a cleanup of four spam messages in #general with a dry run that lists their IDs, asks you to confirm, then deletes only those IDs, while a message posted after the preview stays" width="100%"></a>
</p>

<p align="center">
  <a href="https://pasympa.github.io/discord-mcp/assets/demo-full.mp4"><img src=".github/assets/demo-makeover.webp" alt="One prompt turns a brand-new Discord server into categories, emoji channel names and colored roles, then a second prompt posts a welcome embed that explains each role" width="100%"></a>
</p>

<p align="center"><a href="https://pasympa.github.io/discord-mcp/assets/demo-full.mp4">Watch the full one-minute demo</a>: a bare server made over in three prompts, then a spam cleanup you confirm.</p>

<sub>Calls made live with Claude Code and discord-mcp 2.6.1 on a demo server. The terminal shows the recorded sessions; the Discord views are real captures taken after each prompt. Member and spam messages were posted by a script. Waits, highlights and transitions are edited. After the cleanup, the channel area above the kept messages, which holds Discord's welcome card, a date line and the bot's join line, is masked.</sub>

## What you can ask

| You want to                  | Ask your assistant                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------- |
| Catch up on a busy channel   | "Summarize what's going on in #support and post a recap in #mod-log."                             |
| Turn feedback into a tracker | "Open a bug-tracker forum and file the two open bugs from the recap."                             |
| Stop a spam raid safely      | "A spam raid just hit #general. Preview the cleanup, then remove it."                             |
| Run community events         | "Schedule a community call next Friday at 8 PM Paris time in the voice channel, and announce it." |
| Audit permissions            | "Show me every permission overwrite in the server."                                               |
| Welcome people               | "Create an invite to #welcome that expires in 24 hours."                                          |
| Automate notifications       | "Create a webhook on #deploys and post the release notes as an embed."                            |

## Quick start

1. **Create a bot.** In the [Discord Developer Portal](https://discord.com/developers/applications), create an application, open **Bot**, then **Reset Token** and copy it. On the same page, enable **Server Members Intent** and **Message Content Intent**.
2. **Invite it to your server.** Replace `YOUR_CLIENT_ID` with the Application ID from **General Information**, then open the link:

   ```
   https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&scope=bot&permissions=2833846131354871
   ```

   It requests the permissions most tools use. Remove the ones you do not need in the authorization screen.

3. **Add it to your client.** Use a button above, or paste this into your client's MCP config:

   ```json
   {
     "mcpServers": {
       "discord": {
         "command": "npx",
         "args": ["-y", "@pasympa/discord-mcp"],
         "env": {
           "DISCORD_TOKEN": "YOUR_BOT_TOKEN"
         }
       }
     }
   }
   ```

`npx` downloads and runs the server (Node.js 22 or later); nothing else to install. Per-client instructions are under [Clients](#clients).

You can also install it once with `npm i -g @pasympa/discord-mcp`, which adds a `discord-mcp` command. In the config, set `"command": "discord-mcp"` and remove `args`. If the client does not find it, use the full path that `which discord-mcp` prints (`where discord-mcp` on Windows). Updates are then manual: run `npm i -g @pasympa/discord-mcp` again after a release.

## Expose only what you need

The full set of 108 tools costs about 44k tokens of context when a client loads them all. Most assistants need a fraction of it: set `DISCORD_MCP_TOOLSETS` to the toolsets you want.

| Profile              | `DISCORD_MCP_TOOLSETS`                           | Tools | Context     |
| -------------------- | ------------------------------------------------ | ----- | ----------- |
| Everything (default) | unset                                            | 108   | ~44k tokens |
| Chat assistant       | `discovery,messages`                             | 27    | ~14k tokens |
| Community manager    | `discovery,messages,forums,scheduled_events`     | 44    | ~21k tokens |
| Moderator            | `discovery,members,moderation,roles,permissions` | 34    | ~12k tokens |
| Audit and stats      | `discovery,stats,moderation`                     | 6     | ~2k tokens  |

```json
"env": {
  "DISCORD_TOKEN": "YOUR_BOT_TOKEN",
  "DISCORD_MCP_TOOLSETS": "discovery,messages"
}
```

Context sizes are measured on the `tools/list` response (bytes divided by 4). Toolsets: `discovery`, `messages`, `channels`, `permissions`, `members` (includes kick, ban and timeout), `roles`, `moderation` (the audit log), `screening`, `stats`, `forums`, `webhooks`, `scheduled_events`, `invites`, `dm`, `polls`. A toolset brings its whole module, destructive tools included; an unknown name stops the server at startup instead of exposing everything.

Set `DISCORD_MCP_READ_ONLY=true` to keep only the 37 tools annotated `readOnlyHint: true`, about 15k tokens. It narrows `DISCORD_MCP_TOOLSETS` instead of replacing it: `discovery,messages` then exposes 11 tools, about 6k tokens. A selection with no read-only tool left, such as `channels` alone, stops the server at startup.

## Safety

- **Your bot, your permissions.** The server can only do what the bot's Discord permissions allow.
- **Preview before mass actions.** `discord_bulk_delete_messages`, `discord_bulk_ban`, `discord_bulk_add_role`, `discord_bulk_remove_role`, `discord_prune_members` and `discord_delete_channel` run as a dry run by default and report what would happen. Pass `dry_run: false` to apply. A bulk delete then takes the message IDs from its preview and deletes only those, so a message posted after the preview stays.
- **Confirm before it happens.** Over stdio, when the client supports form elicitation, a call with `dry_run: false` to one of these six tools first asks you to confirm. The question names the target and the count, such as the channel, the messages and how many are older than 14 days, or the members a role change affects. Nothing changes unless you confirm. A decline, a cancel or no answer within 45 seconds ends the call, and the tool says nothing was changed. Clients without form elicitation, and HTTP mode, apply the call as before. Set `DISCORD_MCP_CONFIRM=false` for runs where no one can answer, such as `claude -p` without an `Elicitation` hook.
- **Stay in your servers.** `DISCORD_ALLOWED_GUILDS` restricts every call to the guilds you list, whether the target is addressed by guild, channel, thread, webhook or invite. The DM tools refuse a user who is not a member of any listed guild, even to edit, delete or read a DM sent before the user left.
- **Clear annotations.** Every tool declares `readOnlyHint`, and every write tool declares `destructiveHint`, so clients can approve reads automatically and ask before destructive calls.
- **Read-only mode.** With `DISCORD_MCP_READ_ONLY=true`, the server lists only the tools that declare `readOnlyHint: true`. A call to any other tool fails as an unknown tool. Two reads stay sensitive. `discord_list_webhooks` returns webhook tokens, and a token lets anyone post through its webhook without this server. `discord_read_dms` reads the bot's direct messages with a user. To hide both, leave `webhooks` and `dm` out of `DISCORD_MCP_TOOLSETS`.
- **Keep the token out of files.** Prefer your client's secret prompt (the VS Code button asks for the token) over a config file you might commit.

## Clients

<details>
<summary><strong>Claude Desktop</strong></summary>

**Bundle.** Download `discord-mcp.mcpb` from the [latest release](https://github.com/PaSympa/discord-mcp/releases/latest) and open it. Claude Desktop shows an install screen: enter the bot token there. The other settings are optional and match [Configuration](#configuration). The bundle runs on the Node.js built into Claude Desktop, so there is nothing else to install.

- On Windows, the file may not open in Claude Desktop. Install it from **Settings > Extensions > Advanced settings > Install Extension** instead.
- After you change a setting, quit and reopen Claude Desktop.
- The bundle does not update itself. After each release, download and open the new `discord-mcp.mcpb`.

**Config file.** Or add the config from [Quick start](#quick-start) to `claude_desktop_config.json`, then restart Claude Desktop.

- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

</details>

<details>
<summary><strong>Claude Code</strong></summary>

Anthropic's official `discord` plugin for Claude Code is a [channel](https://code.claude.com/docs/en/channels), in research preview. It lets you chat with your running Claude Code session from Discord. discord-mcp does something else: it gives any MCP client tools to administer and moderate a Discord server.

**Plugin.** In a Claude Code session, run `/plugin install discord-mcp --marketplace PaSympa/discord-mcp`. Claude Code adds the `pasympa` marketplace after you confirm, then opens the plugin for you to install. It asks for the bot token and stores it as a secret, not in `settings.json`. If you skip that prompt, the server stays off until you set the token with `/plugin configure discord-mcp@pasympa`, which also changes the other settings. Restart Claude Code after setting or changing the token. The plugin also brings two skills, `/discord-mcp:channel-digest` and `/discord-mcp:moderation-sweep`. They read without a permission prompt, and nothing that changes Discord happens before you approve it.

**From your shell.** `claude plugin install discord-mcp --marketplace PaSympa/discord-mcp` installs the plugin without starting a session. It does not ask for the token: set it with `/plugin configure discord-mcp@pasympa` in a session, then restart Claude Code.

The one-command install needs Claude Code 2.1.275 or later in a session, and 2.1.292 or later from the shell. On an older version, run `/plugin marketplace add PaSympa/discord-mcp`, then `/plugin install discord-mcp@pasympa`.

**Without the plugin.** You can also add the server with `claude mcp add`, as before. Keep only one of the two, or every tool loads twice.

```bash
claude mcp add discord -e DISCORD_TOKEN=YOUR_BOT_TOKEN -- npx -y @pasympa/discord-mcp
```

</details>

<details>
<summary><strong>Cursor</strong></summary>

Use the **Install in Cursor** button, then replace `YOUR_BOT_TOKEN`. Or add the config from [Quick start](#quick-start) to `~/.cursor/mcp.json`. See the [Cursor MCP docs](https://cursor.com/docs/mcp).

</details>

<details>
<summary><strong>VS Code / GitHub Copilot</strong></summary>

Use the **Install in VS Code** button: VS Code asks for the token and stores it as a secret. Or add this to `.vscode/mcp.json`:

```json
{
  "inputs": [
    {
      "type": "promptString",
      "id": "discord_token",
      "description": "Discord bot token",
      "password": true
    }
  ],
  "servers": {
    "discord": {
      "command": "npx",
      "args": ["-y", "@pasympa/discord-mcp"],
      "env": {
        "DISCORD_TOKEN": "${input:discord_token}"
      }
    }
  }
}
```

See the [VS Code MCP docs](https://code.visualstudio.com/docs/agent-customization/mcp-servers).

</details>

<details>
<summary><strong>Windsurf</strong></summary>

Add the config from [Quick start](#quick-start) to `~/.codeium/windsurf/mcp_config.json`, then refresh the MCP servers list.

</details>

<details>
<summary><strong>Codex CLI</strong></summary>

```bash
codex mcp add discord --env DISCORD_TOKEN=YOUR_BOT_TOKEN -- npx -y @pasympa/discord-mcp
```

</details>

<details>
<summary><strong>Cline</strong></summary>

Open **MCP Servers**, then **Configure**, and add the config from [Quick start](#quick-start) to `cline_mcp_settings.json`.

</details>

<details>
<summary><strong>Docker</strong></summary>

```json
{
  "mcpServers": {
    "discord": {
      "command": "docker",
      "args": ["run", "--rm", "-i", "-e", "DISCORD_TOKEN", "pasympa/discord-mcp:latest"],
      "env": {
        "DISCORD_TOKEN": "YOUR_BOT_TOKEN"
      }
    }
  }
}
```

</details>

<details>
<summary><strong>From source</strong></summary>

```bash
git clone https://github.com/PaSympa/discord-mcp
cd discord-mcp
npm install && npm run build
```

```json
{
  "mcpServers": {
    "discord": {
      "command": "node",
      "args": ["/absolute/path/to/discord-mcp/dist/index.js"],
      "env": {
        "DISCORD_TOKEN": "YOUR_BOT_TOKEN"
      }
    }
  }
}
```

You can also put `DISCORD_TOKEN=YOUR_BOT_TOKEN` in a `.env` file in the folder your client starts the server from; the server loads it on start.

</details>

## Remote clients over HTTP

The OpenAI Responses API, Codex and n8n can reach an MCP server by URL instead of starting it. For them, the server can run as a Streamable HTTP endpoint, protected by a static bearer token:

```bash
export DISCORD_TOKEN=YOUR_BOT_TOKEN
export DISCORD_MCP_HTTP_TOKEN="$(openssl rand -hex 32)"
DISCORD_MCP_TRANSPORT=http npx -y @pasympa/discord-mcp
```

The endpoint is `http://127.0.0.1:3000/mcp`. Every request must carry `Authorization: Bearer <DISCORD_MCP_HTTP_TOKEN>`. Toolsets, read-only mode and `DISCORD_ALLOWED_GUILDS` apply as on stdio.

The token is static: there is no OAuth, so this mode sits outside the MCP authorization spec. ChatGPT connectors need OAuth 2.1 or OpenAI's Secure MCP Tunnel, so this mode is not for ChatGPT.

In Docker, the server must listen on `0.0.0.0` inside the container. Publish the port on the host loopback only:

```bash
docker run --rm -p 127.0.0.1:3000:3000 \
  -e DISCORD_TOKEN -e DISCORD_MCP_HTTP_TOKEN \
  -e DISCORD_MCP_TRANSPORT=http -e DISCORD_MCP_HTTP_HOST=0.0.0.0 \
  pasympa/discord-mcp:latest
```

<details>
<summary><strong>OpenAI Responses API</strong></summary>

The calls come from OpenAI's servers, so the endpoint must be reachable over public HTTPS, behind a reverse proxy or a tunnel. OpenAI does not keep the headers: send them with every request.

```bash
curl https://api.openai.com/v1/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -d '{
    "model": "YOUR_MODEL",
    "input": "List my Discord servers.",
    "tools": [{
      "type": "mcp",
      "server_label": "discord",
      "server_url": "https://discord-mcp.example.com/mcp",
      "headers": { "Authorization": "Bearer YOUR_DISCORD_MCP_HTTP_TOKEN" },
      "require_approval": { "never": { "read_only": true } },
      "allowed_tools": ["discord_list_guilds", "discord_read_messages"]
    }]
  }'
```

With this `require_approval`, only the tools annotated `readOnlyHint: true` run without approval. See the [OpenAI MCP guide](https://developers.openai.com/api/docs/guides/tools-connectors-mcp).

</details>

<details>
<summary><strong>Codex</strong></summary>

Codex runs on your machine, so the local URL works. In `~/.codex/config.toml`:

```toml
[mcp_servers.discord]
url = "http://127.0.0.1:3000/mcp"
bearer_token_env_var = "DISCORD_MCP_HTTP_TOKEN"
```

Or run `codex mcp add discord --url http://127.0.0.1:3000/mcp --bearer-token-env-var DISCORD_MCP_HTTP_TOKEN`. Codex reads the token from that variable in its own environment. See the [Codex MCP docs](https://learn.chatgpt.com/docs/extend/mcp).

</details>

<details>
<summary><strong>n8n</strong></summary>

Add an **MCP Client Tool** node to an AI Agent:

- **Endpoint**: `http://127.0.0.1:3000/mcp`
- **Server Transport**: HTTP Streamable
- **Authentication**: Header Auth, with a credential whose **Name** is `Authorization` and **Value** is `Bearer YOUR_DISCORD_MCP_HTTP_TOKEN`

When n8n runs in Docker, `127.0.0.1` is the n8n container itself. Run the server in a container on the same Docker network, use `http://CONTAINER_NAME:3000/mcp` as the endpoint, and add the container name to `DISCORD_MCP_HTTP_ALLOWED_HOSTS`. n8n Cloud needs a public HTTPS URL. See the [n8n MCP Client Tool docs](https://docs.n8n.io/integrations/builtin/cluster-nodes/sub-nodes/n8n-nodes-langchain.toolmcp/).

</details>

### Security over HTTP

- **Bind address.** The default, `127.0.0.1`, accepts connections from this machine only. Use `0.0.0.0` only inside a container, with the port published on `127.0.0.1`.
- **Token.** Use at least 32 characters: `openssl rand -hex 32` gives 64. Anyone who holds it acts as your bot, with the same toolsets, read-only mode and allow-list. To rotate it, restart the server with a new value.
- **HTTPS.** The server speaks plain HTTP. To reach it from another machine, put it behind a reverse proxy or a tunnel that terminates TLS. Never publish the port on the Internet: the token would travel in clear text.
- **Allowed hosts.** A request needs a `Host` of `localhost`, `127.0.0.1`, `[::1]` or a name in `DISCORD_MCP_HTTP_ALLOWED_HOSTS`. Any request with an `Origin` header is refused, so a web page cannot reach the server, even through DNS rebinding. nginx forwards its upstream address by default, which passes. Caddy forwards the public hostname: list it.
- **Stateless.** Each POST to `/mcp` stands alone, and GET and DELETE answer `405`. If a client drops the connection during a call, the Discord action still completes, so a retry can repeat a write.

## DM relay

A bot DM is one-way by default: when several people send DMs through the same bot, an answer stays in the recipient's DM with the bot and never reaches the person who asked. With `DISCORD_DM_RELAY=true`, `discord_send_dm` takes `relay_to`, the Discord user ID of the person the DM is sent for:

1. The DM opens with `📨 From @sender. Reply to this message to answer them.`
2. When the recipient answers, the bot sends the answer to the sender as a DM, headed `📩 @recipient answered.`, with its attachments, and reacts ✅ on the original.
3. Either side can keep going by replying to the bot's last message: the relay works in both directions.

A Reply goes to the sender of the message it answers, for 90 days; a Reply to any other message is not relayed. A message sent without Reply is relayed only when the bot's latest message in that DM is a relayed one from the last 24 hours (the relay's own notices are skipped by message ID), so an answer to some other bot DM, such as a notification, stays put. When several people relayed to the author in that window, the bot asks for a Reply instead of guessing. Messages in servers and threads never go through the relay.

- **Run exactly one relay per bot.** The relay keeps its state in one process and one file. Run a single replica (in Kubernetes, `replicas: 1` with the `Recreate` strategy) and put `DISCORD_DM_RELAY_STORE` on a persistent volume. Two processes with the relay on would each forward every answer, and a lost file drops the links of past DMs. A stdio server started by one client stops with that client, so use a long-lived server, typically in http mode.
- **Who may send for whom.** Without a gateway, `relay_to` is taken on trust: any caller can name any sender, since every caller shares one token or one process. A gateway that knows its users can name each caller's Discord ID, and `relay_to` must then be the caller's own ID:
  - over http, in a header: set `DISCORD_DM_RELAY_CALLER_HEADER` to its name, such as `x-discord-user-id`;
  - over any transport, stdio included, in the `_meta` of each `tools/call` request: set `DISCORD_DM_RELAY_CALLER_META` to the key, such as `gateway/discordUserId`, and send `"params": { "name": "discord_send_dm", "arguments": {...}, "_meta": { "gateway/discordUserId": "<caller's ID>" } }`.

  The gateway must overwrite that value on every request, never pass a client's value through. With both set, the two must agree, or the request names nobody. Each sender may start 20 relayed DMs per 10 minutes.

- **Relayed messages stay private.** With the relay on, `discord_read_dms` leaves out the messages relayed between people, and the relay's own notices, which name who wrote through the bot, and counts them in `hidden_relayed`. `discord_edit_dm`, `discord_edit_dm_embed` and `discord_delete_dm` refuse a relayed message, so no caller can rewrite what was sent for someone else. Only the DM's own user sees them, and only behind a gateway that proves who is calling. An answer is marked as relayed before it is forwarded; if the store cannot take the mark, the answer is not forwarded, and when the store cannot be read, `discord_read_dms` fails instead of showing everything.
- **Failures are visible.** `discord_send_dm` checks that the store can be written before it sends, and a link that still fails to save after sending is reported in the result instead of an error, so the DM is not sent twice. The recipient gets ✅ once an answer is delivered, or a ⚠️ message saying why not.
- **What it stores.** `DISCORD_DM_RELAY_STORE` holds message IDs, user IDs and timestamps, never message content. It is written with mode 600.
- **Intents.** The relay adds the Direct Messages intent, which is not privileged. Message content in DMs reaches the bot without the Message Content intent.

## Configuration

| Variable                         | Default                        | Description                                                                                                                                                                                                                                        |
| -------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DISCORD_TOKEN`                  | none                           | **Required.** Bot token.                                                                                                                                                                                                                           |
| `DISCORD_MCP_TOOLSETS`           | `all`                          | Comma-separated toolsets to expose (see [Expose only what you need](#expose-only-what-you-need)). Unset, empty or `all` exposes every tool.                                                                                                        |
| `DISCORD_MCP_READ_ONLY`          | `false`                        | Set to `true` to expose only the tools annotated `readOnlyHint: true`. Accepts true/false, 1/0, yes/no or on/off; any other value stops the server at startup.                                                                                     |
| `DISCORD_MCP_CONFIRM`            | `true`                         | Set to `false` to stop asking you to confirm a `dry_run: false` call to the six tools that preview by default (see [Safety](#safety)). Accepts true/false, 1/0, yes/no or on/off; any other value stops the server at startup.                     |
| `DISCORD_ALLOWED_GUILDS`         | all                            | Comma-separated guild IDs the server may act on. Calls that target any other guild are rejected, whether addressed by guild ID, channel ID, thread ID, webhook or invite code. The DM tools refuse a user who is not a member of any listed guild. |
| `DISCORD_MESSAGE_CONTENT`        | `true`                         | Set to `false` to stop requesting the Message Content privileged intent at connect time.                                                                                                                                                           |
| `DISCORD_GUILD_MEMBERS`          | `true`                         | Set to `false` to stop requesting the Server Members privileged intent at connect time.                                                                                                                                                            |
| `DISCORD_MCP_TRANSPORT`          | `stdio`                        | `stdio`, or `http` to serve Streamable HTTP (see [Remote clients over HTTP](#remote-clients-over-http)). Any other value stops the server at startup.                                                                                              |
| `DISCORD_MCP_HTTP_TOKEN`         | none                           | **Required in http mode.** Bearer token every request must carry: at least 32 characters from the RFC 6750 b64token alphabet (letters, digits, `-._~+/`, trailing `=`), different from `DISCORD_TOKEN`.                                            |
| `DISCORD_MCP_HTTP_HOST`          | `127.0.0.1`                    | Address to listen on in http mode.                                                                                                                                                                                                                 |
| `DISCORD_MCP_HTTP_PORT`          | `3000`                         | Port to listen on in http mode.                                                                                                                                                                                                                    |
| `DISCORD_MCP_HTTP_ALLOWED_HOSTS` | none                           | Comma-separated hostnames, without port, accepted in the `Host` header besides `localhost`, `127.0.0.1` and `[::1]`, such as the public name a reverse proxy forwards.                                                                             |
| `DISCORD_DM_RELAY`               | `false`                        | Set to `true` to relay answers to DMs sent with `relay_to` back to their sender (see [DM relay](#dm-relay)). Accepts true/false, 1/0, yes/no or on/off; any other value stops the server at startup.                                               |
| `DISCORD_DM_RELAY_STORE`         | `~/.discord-mcp/dm-relay.json` | File where the DM relay keeps who wrote to whom.                                                                                                                                                                                                   |
| `DISCORD_DM_RELAY_CALLER_HEADER` | none                           | Name of a request header in which a trusted gateway sets the caller's Discord user ID. When set, `relay_to` must equal it, and `discord_read_dms` shows relayed messages only to that user (see [DM relay](#dm-relay)).                            |
| `DISCORD_DM_RELAY_CALLER_META`   | none                           | Key in the `_meta` of each `tools/call` request where a trusted gateway sets the caller's Discord user ID. Works over stdio. Same effect as `DISCORD_DM_RELAY_CALLER_HEADER` (see [DM relay](#dm-relay)).                                          |

The intent flags only change what the bot requests when it connects. Requesting a privileged intent that is not enabled in the Developer Portal closes the connection with code `4014`; set the flag to `false` to connect anyway. What the tools can read is governed by the portal toggles: every message is fetched over the REST API, which Discord gates on the portal setting alone. With Message Content off in the portal, message bodies come back empty (`content`, `embeds`, `attachments`), except the bot's own messages, DMs and messages that mention the bot; with Server Members off, member listing fails.

### Command-line options

Since 2.7.0, two settings also exist as command-line options, for clients and catalogs that can pass arguments but not these variables. An option given on the command line overrides its variable, over stdio and HTTP alike. Older versions ignore their arguments: on 2.6.x, `--read-only` still exposes the write tools.

| Option              | Overrides               | Description                                                                                                                                                  |
| ------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--toolsets <list>` | `DISCORD_MCP_TOOLSETS`  | Comma-separated toolsets to expose, or `all`. Also `--toolsets=<list>`. An unknown name, an empty list or a second `--toolsets` stops the server at startup. |
| `--read-only`       | `DISCORD_MCP_READ_ONLY` | Expose only the tools annotated `readOnlyHint: true`, whatever the variable holds.                                                                           |
| `--help`            | none                    | Print the usage on stderr and exit. Also `-h`.                                                                                                               |

The options follow the package name in `args`, and the token stays in `env`:

```json
"command": "npx",
"args": ["-y", "@pasympa/discord-mcp", "--toolsets", "discovery,messages", "--read-only"],
"env": { "DISCORD_TOKEN": "YOUR_BOT_TOKEN" }
```

A catalog that pins a version needs 2.7.0 or later, such as `npx -y @pasympa/discord-mcp@2.7.0 --toolsets discovery,messages`. Any other argument stops the server at startup and lists the supported options.

## Tools

108 tools in 15 toolsets. Each one documents its permissions, side effects and return shape in its description.

<details>
<summary><strong>Discovery</strong> (4 tools)</summary>

| Tool                           | Description                                                      |
| ------------------------------ | ---------------------------------------------------------------- |
| `discord_list_guilds`          | List all servers the bot is connected to                         |
| `discord_get_guild_info`       | Get detailed guild info (name, members, channels, roles, boosts) |
| `discord_list_channels`        | List all channels in a guild grouped by category                 |
| `discord_find_channel_by_name` | Find a channel by name (partial match)                           |

</details>

<details>
<summary><strong>Messages</strong> (23 tools)</summary>

| Tool                              | Description                                              |
| --------------------------------- | -------------------------------------------------------- |
| `discord_read_messages`           | Read messages, paging back through history               |
| `discord_send_message`            | Send a text message, optionally with files               |
| `discord_reply_message`           | Reply to a specific message, optionally with files       |
| `discord_edit_message`            | Edit a message sent by the bot                           |
| `discord_delete_message`          | Delete a specific message                                |
| `discord_add_reaction`            | Add a reaction emoji to a message                        |
| `discord_remove_reactions`        | Remove reactions (all, by emoji, or by user)             |
| `discord_get_reactions`           | List users who reacted with a specific emoji             |
| `discord_create_thread`           | Create a public or private thread                        |
| `discord_add_thread_member`       | Add a member to a thread                                 |
| `discord_remove_thread_member`    | Remove a member from a thread                            |
| `discord_list_channel_threads`    | List a text channel's threads, paged                     |
| `discord_bulk_delete_messages`    | Delete up to 100 messages by ID, after a preview         |
| `discord_send_embed`              | Send a rich embed with all options, and optional files   |
| `discord_edit_embed`              | Edit an embed previously sent by the bot                 |
| `discord_send_multiple_embeds`    | Send up to 10 embeds in one message, and optional files  |
| `discord_pin_message`             | Pin or unpin a message                                   |
| `discord_get_message_attachments` | List a message's attachments with download urls          |
| `discord_fetch_pinned_messages`   | List a channel's pinned messages, paged                  |
| `discord_search_messages`         | Search messages by keyword (last 100)                    |
| `discord_search_guild_messages`   | Search across every channel using Discord's search index |
| `discord_crosspost_message`       | Publish a message to announcement channel followers      |
| `discord_forward_message`         | Forward a message to another channel                     |

</details>

<details>
<summary><strong>Polls</strong> (4 tools)</summary>

| Tool                       | Description                                      |
| -------------------------- | ------------------------------------------------ |
| `discord_create_poll`      | Create a native poll with up to 10 answers       |
| `discord_get_poll_results` | Read a poll's current question, answers, votes   |
| `discord_end_poll`         | End a poll immediately instead of waiting it out |
| `discord_get_poll_voters`  | List the users who voted for one answer, by page |

</details>

<details>
<summary><strong>Channels</strong> (7 tools)</summary>

| Tool                                  | Description                              |
| ------------------------------------- | ---------------------------------------- |
| `discord_create_channel`              | Create a text, voice channel or category |
| `discord_delete_channel`              | Delete a channel                         |
| `discord_edit_channel`                | Edit name, topic, slowmode, NSFW flag    |
| `discord_move_channel`                | Move a channel into/out of a category    |
| `discord_clone_channel`               | Clone a channel with its permissions     |
| `discord_set_channel_position`        | Set display position within a category   |
| `discord_follow_announcement_channel` | Follow an announcement channel           |

</details>

<details>
<summary><strong>Channel permissions</strong> (7 tools)</summary>

| Tool                                | Description                                      |
| ----------------------------------- | ------------------------------------------------ |
| `discord_lock_channel_permissions`  | Sync permissions with parent category            |
| `discord_get_channel_permissions`   | List all permission overwrites on a channel      |
| `discord_set_role_permission`       | Allow/deny permissions for a role on a channel   |
| `discord_set_member_permission`     | Allow/deny permissions for a member on a channel |
| `discord_reset_channel_permissions` | Remove all overwrites (reset to inherited)       |
| `discord_copy_permissions`          | Copy overwrites from one channel to another      |
| `discord_audit_permissions`         | Full permission audit for all channels           |

</details>

<details>
<summary><strong>Members</strong> (11 tools)</summary>

| Tool                      | Description                                          |
| ------------------------- | ---------------------------------------------------- |
| `discord_list_members`    | List guild members with their roles                  |
| `discord_get_member_info` | Detailed member info (roles, permissions, join date) |
| `discord_search_members`  | Search members by username or nickname               |
| `discord_set_nickname`    | Set or clear a member's nickname                     |
| `discord_kick_member`     | Kick a member                                        |
| `discord_ban_member`      | Ban a member (optionally delete recent messages)     |
| `discord_unban_member`    | Unban a user                                         |
| `discord_bulk_ban`        | Ban multiple users at once (raid mitigation)         |
| `discord_list_bans`       | List all banned users                                |
| `discord_timeout_member`  | Timeout a member (0 to remove)                       |
| `discord_prune_members`   | Remove inactive members (with dry run)               |

</details>

<details>
<summary><strong>Roles</strong> (11 tools)</summary>

| Tool                        | Description                                                |
| --------------------------- | ---------------------------------------------------------- |
| `discord_list_roles`        | List all roles with permissions and member count           |
| `discord_create_role`       | Create a new role                                          |
| `discord_edit_role`         | Edit a role (name, color, permissions, hoist, mentionable) |
| `discord_delete_role`       | Delete a role                                              |
| `discord_add_role`          | Assign a role to a member                                  |
| `discord_remove_role`       | Remove a role from a member                                |
| `discord_bulk_add_role`     | Assign a role to up to 50 members, after a preview         |
| `discord_bulk_remove_role`  | Remove a role from up to 50 members, after a preview       |
| `discord_get_role_members`  | List all members with a specific role                      |
| `discord_set_role_position` | Change a role's position in the hierarchy                  |
| `discord_set_role_icon`     | Set a custom icon or unicode emoji on a role               |

</details>

<details>
<summary><strong>Forums</strong> (10 tools)</summary>

| Tool                           | Description                          |
| ------------------------------ | ------------------------------------ |
| `discord_get_forum_channels`   | List all forum channels in a guild   |
| `discord_create_forum_channel` | Create a new forum channel           |
| `discord_create_forum_post`    | Create a forum post (files optional) |
| `discord_get_forum_post`       | Get a post's details and messages    |
| `discord_list_forum_threads`   | List threads (active + archived)     |
| `discord_reply_to_forum`       | Reply to a post (files optional)     |
| `discord_delete_forum_post`    | Delete a forum thread                |
| `discord_get_forum_tags`       | Get available tags                   |
| `discord_set_forum_tags`       | Set/update tags on a forum           |
| `discord_update_forum_post`    | Update title, archived, locked, tags |

</details>

<details>
<summary><strong>Webhooks</strong> (8 tools)</summary>

| Tool                             | Description                                       |
| -------------------------------- | ------------------------------------------------- |
| `discord_create_webhook`         | Create a webhook on a channel                     |
| `discord_send_webhook_message`   | Send via webhook (username/avatar, embeds, files) |
| `discord_edit_webhook`           | Edit a webhook's name, avatar, or channel         |
| `discord_delete_webhook`         | Delete a webhook                                  |
| `discord_list_webhooks`          | List webhooks for a channel or guild              |
| `discord_edit_webhook_message`   | Edit a message sent by a webhook                  |
| `discord_delete_webhook_message` | Delete a message sent by a webhook                |
| `discord_fetch_webhook_message`  | Fetch a specific webhook message                  |

</details>

<details>
<summary><strong>Scheduled events</strong> (7 tools)</summary>

| Tool                             | Description                               |
| -------------------------------- | ----------------------------------------- |
| `discord_list_scheduled_events`  | List all scheduled events in a guild      |
| `discord_get_scheduled_event`    | Get detailed info about a scheduled event |
| `discord_create_scheduled_event` | Create a voice, stage, or external event  |
| `discord_edit_scheduled_event`   | Edit an existing scheduled event          |
| `discord_delete_scheduled_event` | Delete a scheduled event                  |
| `discord_get_event_subscribers`  | Get users who marked "Interested"         |
| `discord_create_event_invite`    | Create an invite linked to an event       |

</details>

<details>
<summary><strong>Direct messages</strong> (7 tools)</summary>

| Tool                    | Description                                      |
| ----------------------- | ------------------------------------------------ |
| `discord_send_dm`       | Send a direct message to a user by their user ID |
| `discord_send_dm_embed` | Send an embed in a DM to a user                  |
| `discord_read_dms`      | Read message history from a DM conversation      |
| `discord_reply_dm`      | Reply to a specific DM message                   |
| `discord_edit_dm`       | Edit a previously sent DM (text)                 |
| `discord_edit_dm_embed` | Edit a previously sent DM embed                  |
| `discord_delete_dm`     | Delete a DM message                              |

</details>

<details>
<summary><strong>Invites</strong> (5 tools)</summary>

| Tool                           | Description                             |
| ------------------------------ | --------------------------------------- |
| `discord_list_invites`         | List all active invites in a guild      |
| `discord_list_channel_invites` | List invites for a specific channel     |
| `discord_get_invite`           | Get details about an invite by its code |
| `discord_create_invite`        | Create an invite link for a channel     |
| `discord_delete_invite`        | Revoke an invite                        |

</details>

<details>
<summary><strong>Moderation, screening and stats</strong> (4 tools)</summary>

| Tool                                  | Description                                         |
| ------------------------------------- | --------------------------------------------------- |
| `discord_get_audit_log`               | Fetch the guild audit log                           |
| `discord_get_membership_screening`    | Get the membership screening form                   |
| `discord_update_membership_screening` | Update screening rules for new members              |
| `discord_get_server_stats`            | Server stats: members, channels, roles, boost level |

</details>

## Troubleshooting

- **Every call fails with close code `4014`.** The bot requests a privileged intent that is off in the Developer Portal. Enable Server Members and Message Content there, or set `DISCORD_GUILD_MEMBERS=false` / `DISCORD_MESSAGE_CONTENT=false`.
- **Messages come back with empty text.** Message Content is off in the portal. Enable it; the flag alone does not change what the REST API returns.
- **A read fails with "lacks the Read Message History permission".** Without it, Discord returns an empty list rather than an error, so the read tools report the missing permission instead of an empty channel. Grant it in the channel, or in the parent channel of a thread.
- **`Missing Access` or `Missing Permissions`.** The bot cannot see the channel, or the target role or member sits above the bot's highest role. Check overwrites with `discord_get_channel_permissions`.
- **Finding IDs.** Enable **Developer Mode** in Discord (Settings, Advanced), then right-click a server, channel or user and choose **Copy ID**.

## Contributing

Contributions are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) covers the module layout, the tool definition quality bar and the release flow. Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## License

MIT, see [LICENSE](LICENSE). discord-mcp is an independent open-source project, not affiliated with or endorsed by Discord Inc.

VS Code and VS Code Insiders icons: [Codicons](https://github.com/microsoft/vscode-codicons) © Microsoft Corporation, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
