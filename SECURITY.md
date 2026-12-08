# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in this project, please report it responsibly:

1. **Do not** open a public GitHub issue
2. Use [GitHub Security Advisories](https://github.com/PaSympa/discord-mcp/security/advisories/new) (private report to the maintainer)
3. Include a description of the vulnerability and steps to reproduce

## Bot Token Security

- Never commit your Discord bot token to version control
- Use environment variables or a `.env` file (already in `.gitignore`)
- Rotate your token immediately if it is ever exposed
- Give the bot only the permissions it needs for your use case

## HTTP Mode

By default the server speaks MCP over stdio and opens no port. `DISCORD_MCP_TRANSPORT=http` turns on a Streamable HTTP endpoint at `/mcp` instead.

- Every request must carry `Authorization: Bearer <DISCORD_MCP_HTTP_TOKEN>`. The server does not start without that token, with one shorter than 32 characters, or with one equal to `DISCORD_TOKEN`. `openssl rand -hex 32` gives a suitable one. Anyone who holds it acts as your bot.
- The server listens on `127.0.0.1:3000` by default, which accepts connections from this machine only.
- A request needs a `Host` of `localhost`, `127.0.0.1`, `[::1]` or a name in `DISCORD_MCP_HTTP_ALLOWED_HOSTS`. Any request with an `Origin` header is refused, so a web page cannot reach the server, even through DNS rebinding.
- The token is static: there is no OAuth. The server speaks plain HTTP. Never publish the port on the Internet. To reach it from another machine, put it behind a reverse proxy or a tunnel that terminates TLS.
- A local file `path` is refused, even with `DISCORD_UPLOAD_DIRS` set, unless `DISCORD_UPLOAD_OVER_HTTP=true`. Every holder of the token could otherwise post the files in those folders to Discord.

Details: [Security over HTTP](https://github.com/PaSympa/discord-mcp#security-over-http) in the README.

## Local Files

By default the server attaches no file from disk. `DISCORD_UPLOAD_DIRS` lists the folders the send tools may attach files from, by `path`.

- A relative entry or a filesystem root stops the server at startup. A relative entry would resolve against the folder the client starts the server in.
- A path is checked as written against the folders before any disk access, then again once links are resolved. A link out of the folders is refused.
- Missing, outside, a folder or a link out: every refusal reads the same, so a caller cannot probe the disk.
- The file is opened without following a link. The server then checks that its real path still leads to that same file, and reads it through that one descriptor. A file swapped after the check is not the one sent.
- The no-follow open is POSIX only. Windows has no such flag, so there the post-open check is the only guard.
- The files of one call hold just under 1 MiB together. A larger file is refused before it is read. An empty file is refused.
- List only folders meant for sharing. Whoever drives the tools, a prompt injection included, can post any file in them.
- **Limit.** Whoever can write inside a listed folder can make the server send a file from outside it. A hard link does it, and so can a folder swapped during the call. List only folders that untrusted processes cannot write to.
