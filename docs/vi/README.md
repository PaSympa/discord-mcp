<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../.github/assets/banner-dark.png">
  <img alt="discord-mcp: để trợ lý AI của bạn vận hành máy chủ Discord" src="../../.github/assets/banner-light.png" width="100%">
</picture>

[![npm](https://img.shields.io/npm/v/@pasympa/discord-mcp)](https://www.npmjs.com/package/@pasympa/discord-mcp)
[![npm downloads](https://img.shields.io/npm/dm/@pasympa/discord-mcp)](https://www.npmjs.com/package/@pasympa/discord-mcp)
[![Docs](https://img.shields.io/badge/docs-pasympa.github.io-5865F2)](https://pasympa.github.io/discord-mcp/)
[![License](https://img.shields.io/github/license/PaSympa/discord-mcp)](../../LICENSE)
[![discord-mcp MCP server](https://glama.ai/mcp/servers/PaSympa/discord-mcp/badges/score.svg)](https://glama.ai/mcp/servers/PaSympa/discord-mcp)
[![Canopii Trust Score](https://index.canopii.dev/api/badge/io.github.PaSympa/discord-mcp)](https://index.canopii.dev/server/io.github.PaSympa/discord-mcp)

[![Install in VS Code](../../.github/assets/install-vscode.svg)](https://vscode.dev/redirect/mcp/install?name=discord&inputs=%5B%7B%22type%22%3A%22promptString%22%2C%22id%22%3A%22discord_token%22%2C%22description%22%3A%22Discord%20bot%20token%22%2C%22password%22%3Atrue%7D%5D&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40pasympa%2Fdiscord-mcp%22%5D%2C%22env%22%3A%7B%22DISCORD_TOKEN%22%3A%22%24%7Binput%3Adiscord_token%7D%22%7D%7D)
[![Install in VS Code Insiders](../../.github/assets/install-vscode-insiders.svg)](https://insiders.vscode.dev/redirect/mcp/install?name=discord&inputs=%5B%7B%22type%22%3A%22promptString%22%2C%22id%22%3A%22discord_token%22%2C%22description%22%3A%22Discord%20bot%20token%22%2C%22password%22%3Atrue%7D%5D&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40pasympa%2Fdiscord-mcp%22%5D%2C%22env%22%3A%7B%22DISCORD_TOKEN%22%3A%22%24%7Binput%3Adiscord_token%7D%22%7D%7D&quality=insiders)
[![Install in Cursor](../../.github/assets/install-cursor.svg)](https://cursor.com/install-mcp?name=discord&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBwYXN5bXBhL2Rpc2NvcmQtbWNwIl0sImVudiI6eyJESVNDT1JEX1RPS0VOIjoiWU9VUl9CT1RfVE9LRU4ifX0%3D)
[![Install in Claude Desktop](../../.github/assets/install-claude-desktop.svg)](https://github.com/PaSympa/discord-mcp/releases/latest/download/discord-mcp.mcpb)

[English](../../README.md) · **Tiếng Việt** · [Français](../fr/README.md)

</div>

> Đây là bản dịch tiếng Việt của [README.md](../../README.md), dịch từ nội dung tiếng Anh trên `main` tại `a0876dc` (2026-12-15, sau v2.7.1). Bản tiếng Anh là bản gốc: nếu hai bản khác nhau, hãy theo bản tiếng Anh.

**discord-mcp** kết nối Claude, Codex, Cursor, VS Code và mọi MCP client khác với máy chủ Discord của bạn thông qua bot do chính bạn sở hữu. Bạn chỉ cần hỏi bằng ngôn ngữ tự nhiên: trợ lý AI sẽ đọc kênh, trả lời, kiểm duyệt, quản lý role, kênh, forum và sự kiện, với 109 tool phía sau.

## Xem thực tế

<p align="center">
  <a href="https://pasympa.github.io/discord-mcp/assets/demo-full.mp4"><img src="../../.github/assets/demo.webp" alt="Claude Code xem trước việc dọn bốn tin nhắn spam trong #general bằng một lần chạy thử liệt kê ID của chúng, hỏi bạn xác nhận, rồi chỉ xóa đúng các ID đó, trong khi tin nhắn được đăng sau lần xem trước vẫn còn nguyên" width="100%"></a>
</p>

<p align="center">
  <a href="https://pasympa.github.io/discord-mcp/assets/demo-full.mp4"><img src="../../.github/assets/demo-makeover.webp" alt="Một prompt biến máy chủ Discord mới tinh thành các danh mục, kênh có tên kèm emoji và role có màu, rồi prompt thứ hai đăng một embed chào mừng giải thích từng role" width="100%"></a>
</p>

<p align="center"><a href="https://pasympa.github.io/discord-mcp/assets/demo-full.mp4">Xem bản demo đầy đủ dài một phút</a>: một máy chủ trống được dựng lại chỉ với ba prompt, rồi dọn spam có bước bạn xác nhận.</p>

<sub>Các lệnh gọi được thực hiện trực tiếp bằng Claude Code và discord-mcp 2.6.1 trên một máy chủ demo. Terminal hiển thị các phiên đã ghi lại; ảnh Discord là ảnh chụp thật sau mỗi prompt. Tin nhắn của thành viên và tin spam được đăng bằng script. Thời gian chờ, phần làm nổi bật và hiệu ứng chuyển cảnh đã được biên tập. Sau khi dọn dẹp, vùng kênh phía trên các tin nhắn được giữ lại (gồm thẻ chào mừng của Discord, dòng ngày và dòng bot tham gia) đã được che đi.</sub>

## Bạn có thể yêu cầu gì

| Bạn muốn                          | Hãy nói với trợ lý                                                                                                         |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Bắt kịp một kênh đang rất sôi nổi | "Tóm tắt những gì đang diễn ra trong #support và đăng bản tóm tắt vào #mod-log."                                           |
| Biến phản hồi thành bảng theo dõi | "Mở một forum theo dõi lỗi và tạo bài cho hai lỗi đang mở trong bản tóm tắt."                                              |
| Chặn đợt spam một cách an toàn    | "Một đợt spam vừa tấn công #general. Cho tôi xem trước việc dọn dẹp, rồi xóa nó đi."                                       |
| Tổ chức sự kiện cộng đồng         | "Lên lịch một buổi gặp cộng đồng vào 8 giờ tối thứ Sáu tuần sau, giờ Paris, trong kênh thoại, và thông báo cho mọi người." |
| Kiểm tra phân quyền               | "Cho tôi xem mọi permission overwrite trong máy chủ."                                                                      |
| Chào đón thành viên mới           | "Tạo một lời mời vào #welcome, hết hạn sau 24 giờ."                                                                        |
| Tự động hóa thông báo             | "Tạo một webhook trên #deploys và đăng ghi chú phát hành dưới dạng embed."                                                 |

## Bắt đầu nhanh

1. **Tạo bot.** Trong [Discord Developer Portal](https://discord.com/developers/applications), tạo một application, mở mục **Bot**, bấm **Reset Token** rồi sao chép token. Cũng trên trang đó, bật **Server Members Intent** và **Message Content Intent**.
2. **Mời bot vào máy chủ.** Thay `YOUR_CLIENT_ID` bằng Application ID trong **General Information**, rồi mở liên kết:

   ```
   https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&scope=bot&permissions=2833846131354871
   ```

   Liên kết này xin các quyền mà đa số tool cần. Hãy bỏ những quyền bạn không dùng ngay trong màn hình cấp quyền.

3. **Thêm vào client của bạn.** Dùng một nút ở trên, hoặc dán đoạn sau vào cấu hình MCP của client:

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

`npx` sẽ tải và chạy server (cần Node.js 22 trở lên); không phải cài thêm gì khác. Hướng dẫn cho từng client nằm ở mục [Client](#client).

Bạn cũng có thể cài một lần bằng `npm i -g @pasympa/discord-mcp`, lệnh này thêm lệnh `discord-mcp`. Trong cấu hình, đặt `"command": "discord-mcp"` và bỏ `args`. Nếu client không tìm thấy lệnh, hãy dùng đường dẫn đầy đủ do `which discord-mcp` in ra (`where discord-mcp` trên Windows). Khi đó việc cập nhật là thủ công: chạy lại `npm i -g @pasympa/discord-mcp` sau mỗi bản phát hành.

## Chỉ mở những gì bạn cần

Bộ đầy đủ 109 tool tốn khoảng 47k token ngữ cảnh khi client nạp hết. Đa số trợ lý chỉ cần một phần nhỏ: hãy đặt `DISCORD_MCP_TOOLSETS` thành các toolset bạn muốn.

| Hồ sơ                 | `DISCORD_MCP_TOOLSETS`                           | Số tool | Ngữ cảnh   |
| --------------------- | ------------------------------------------------ | ------- | ---------- |
| Tất cả (mặc định)     | không đặt                                        | 109     | ~47k token |
| Trợ lý trò chuyện     | `discovery,messages`                             | 28      | ~15k token |
| Quản lý cộng đồng     | `discovery,messages,forums,scheduled_events`     | 45      | ~23k token |
| Kiểm duyệt viên       | `discovery,members,moderation,roles,permissions` | 35      | ~13k token |
| Kiểm toán và thống kê | `discovery,stats,moderation`                     | 7       | ~3k token  |

```json
"env": {
  "DISCORD_TOKEN": "YOUR_BOT_TOKEN",
  "DISCORD_MCP_TOOLSETS": "discovery,messages"
}
```

Dung lượng ngữ cảnh được đo trên phản hồi `tools/list` (số byte chia 4). Các toolset: `discovery`, `messages`, `channels`, `permissions`, `members` (gồm kick, ban và timeout), `roles`, `moderation` (nhật ký kiểm toán), `screening`, `stats`, `forums`, `webhooks`, `scheduled_events`, `invites`, `dm`, `polls`. Một toolset mang theo cả module của nó, kể cả các tool có tính hủy diệt; một tên không tồn tại sẽ khiến server dừng ngay khi khởi động thay vì mở toàn bộ tool.

Đặt `DISCORD_MCP_READ_ONLY=true` để chỉ giữ 38 tool được đánh dấu `readOnlyHint: true`, khoảng 16k token. Biến này thu hẹp `DISCORD_MCP_TOOLSETS` chứ không thay thế nó: `discovery,messages` khi đó chỉ mở 12 tool, khoảng 6k token. Nếu lựa chọn không còn tool chỉ-đọc nào, ví dụ chỉ có `channels`, server sẽ dừng khi khởi động.

## An toàn

- **Bot của bạn, quyền của bạn.** Server chỉ làm được những gì quyền Discord của bot cho phép.
- **Xem trước khi làm hàng loạt.** `discord_bulk_delete_messages`, `discord_bulk_ban`, `discord_bulk_add_role`, `discord_bulk_remove_role`, `discord_prune_members` và `discord_delete_channel` mặc định chạy thử (dry run) và báo lại điều sẽ xảy ra. Truyền `dry_run: false` để thực hiện thật. Khi đó, lệnh xóa hàng loạt lấy các ID tin nhắn từ bản xem trước và chỉ xóa đúng những tin đó, nên tin nhắn đăng sau lần xem trước vẫn còn.
- **Xác nhận trước khi thực hiện.** Qua stdio, nếu client hỗ trợ form elicitation, một lệnh gọi với `dry_run: false` tới một trong sáu tool này sẽ hỏi bạn xác nhận trước. Câu hỏi nêu rõ đối tượng và số lượng, chẳng hạn kênh, các tin nhắn và bao nhiêu tin cũ hơn 14 ngày, hoặc các thành viên bị ảnh hưởng bởi thay đổi role. Không có gì thay đổi nếu bạn không xác nhận. Từ chối, hủy hoặc không trả lời trong 45 giây sẽ kết thúc lệnh gọi, và tool báo rằng chưa có gì bị thay đổi. Client không hỗ trợ form elicitation, và chế độ HTTP, vẫn áp dụng lệnh gọi như trước. Đặt `DISCORD_MCP_CONFIRM=false` cho những lần chạy không có ai để trả lời, chẳng hạn `claude -p` mà không có hook `Elicitation`.
- **Chỉ trong các máy chủ của bạn.** `DISCORD_ALLOWED_GUILDS` giới hạn mọi lệnh gọi trong các guild bạn liệt kê, dù đối tượng được chỉ định bằng guild, kênh, thread, webhook hay lời mời. Các tool DM từ chối người dùng không phải thành viên của bất kỳ guild nào trong danh sách, kể cả khi sửa, xóa hoặc đọc một DM đã gửi trước khi người đó rời đi.
- **Annotation rõ ràng.** Mọi tool đều khai báo `readOnlyHint`, và mọi tool ghi đều khai báo `destructiveHint`, để client tự động chấp thuận các thao tác đọc và hỏi trước các lệnh có tính hủy diệt.
- **Chế độ chỉ-đọc.** Với `DISCORD_MCP_READ_ONLY=true`, server chỉ liệt kê các tool khai báo `readOnlyHint: true`. Gọi bất kỳ tool nào khác sẽ thất bại như gọi một tool không tồn tại. Có hai thao tác đọc vẫn nhạy cảm. `discord_list_webhooks` trả về token của webhook, mà token cho phép bất kỳ ai đăng tin qua webhook đó mà không cần server này. `discord_read_dms` đọc các tin nhắn trực tiếp giữa bot và một người dùng. Để ẩn cả hai, đừng đưa `webhooks` và `dm` vào `DISCORD_MCP_TOOLSETS`.
- **Chỉ đọc file cục bộ từ các thư mục bạn liệt kê.** Các tool gửi tin đính kèm file theo `path` chỉ trong những thư mục nằm ở `DISCORD_UPLOAD_DIRS`, và từ chối mọi đường dẫn khi biến này chưa được đặt. Đường dẫn nằm ngoài, không tồn tại, là một thư mục hoặc là một liên kết trỏ ra ngoài đều nhận cùng một lời từ chối, nên người gọi không thể dò đĩa. Chỉ liệt kê các thư mục dành để chia sẻ: bất kỳ ai điều khiển các tool, kể cả prompt injection, đều có thể đăng mọi file trong đó. Bất kỳ ai ghi được vào một thư mục đã liệt kê có thể khiến server gửi một file nằm ngoài thư mục đó, thông qua hard link hoặc một thư mục bị tráo trong lúc đang gọi. Chỉ liệt kê các thư mục mà tiến trình không đáng tin không thể ghi vào. Cách mở file không đi theo liên kết (no-follow) chỉ có trên POSIX.
- **Không để token trong file.** Hãy ưu tiên ô nhập bí mật của client (nút VS Code sẽ hỏi token) hơn là một file cấu hình mà bạn có thể lỡ commit.

## Client

<details>
<summary><strong>Claude Desktop</strong></summary>

**Bundle.** Tải `discord-mcp.mcpb` từ [bản phát hành mới nhất](https://github.com/PaSympa/discord-mcp/releases/latest) và mở nó. Claude Desktop hiện màn hình cài đặt: nhập token của bot vào đó. Các thiết lập khác là tùy chọn và tương ứng với mục [Cấu hình](#cấu-hình). Bundle chạy trên Node.js tích hợp sẵn trong Claude Desktop, nên không cần cài thêm gì.

- Trên Windows, file có thể không mở được trong Claude Desktop. Khi đó hãy cài qua **Settings > Extensions > Advanced settings > Install Extension**.
- Sau khi đổi một thiết lập, hãy thoát và mở lại Claude Desktop.
- Bundle không tự cập nhật. Sau mỗi bản phát hành, hãy tải và mở `discord-mcp.mcpb` mới.

**File cấu hình.** Hoặc thêm cấu hình ở [Bắt đầu nhanh](#bắt-đầu-nhanh) vào `claude_desktop_config.json`, rồi khởi động lại Claude Desktop.

- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

</details>

<details>
<summary><strong>Claude Code</strong></summary>

Plugin `discord` chính thức của Anthropic cho Claude Code là một [channel](https://code.claude.com/docs/en/channels), đang ở bản research preview. Nó cho phép bạn trò chuyện với phiên Claude Code đang chạy từ Discord. discord-mcp làm việc khác: nó cung cấp cho mọi MCP client các tool để quản trị và kiểm duyệt một máy chủ Discord.

**Plugin.** Trong một phiên Claude Code, chạy `/plugin install discord-mcp --marketplace PaSympa/discord-mcp`. Claude Code thêm marketplace `pasympa` sau khi bạn xác nhận, rồi mở plugin để bạn cài. Nó hỏi token của bot và lưu như một bí mật, không lưu trong `settings.json`. Nếu bạn bỏ qua câu hỏi đó, server sẽ tắt cho đến khi bạn đặt token bằng `/plugin configure discord-mcp@pasympa`, lệnh này cũng dùng để đổi các thiết lập khác. Hãy khởi động lại Claude Code sau khi đặt hoặc đổi token. Plugin còn mang theo hai skill, `/discord-mcp:channel-digest` và `/discord-mcp:moderation-sweep`. Chúng đọc dữ liệu mà không hiện hộp thoại xin quyền, và không có thao tác nào thay đổi Discord diễn ra trước khi bạn chấp thuận.

**Từ shell.** `claude plugin install discord-mcp --marketplace PaSympa/discord-mcp` cài plugin mà không mở phiên làm việc. Lệnh này không hỏi token: hãy đặt token bằng `/plugin configure discord-mcp@pasympa` trong một phiên, rồi khởi động lại Claude Code.

Lệnh cài một bước cần Claude Code 2.1.275 trở lên khi chạy trong phiên, và 2.1.292 trở lên khi chạy từ shell. Với phiên bản cũ hơn, hãy chạy `/plugin marketplace add PaSympa/discord-mcp`, rồi `/plugin install discord-mcp@pasympa`.

**Không dùng plugin.** Bạn cũng có thể thêm server bằng `claude mcp add` như trước. Chỉ giữ một trong hai cách, nếu không mọi tool sẽ bị nạp hai lần.

```bash
claude mcp add discord -e DISCORD_TOKEN=YOUR_BOT_TOKEN -- npx -y @pasympa/discord-mcp
```

</details>

<details>
<summary><strong>Cursor</strong></summary>

Dùng nút **Install in Cursor**, rồi thay `YOUR_BOT_TOKEN`. Hoặc thêm cấu hình ở [Bắt đầu nhanh](#bắt-đầu-nhanh) vào `~/.cursor/mcp.json`. Xem [tài liệu MCP của Cursor](https://cursor.com/docs/mcp).

</details>

<details>
<summary><strong>VS Code / GitHub Copilot</strong></summary>

Dùng nút **Install in VS Code**: VS Code sẽ hỏi token và lưu như một bí mật. Hoặc thêm đoạn sau vào `.vscode/mcp.json`:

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

Xem [tài liệu MCP của VS Code](https://code.visualstudio.com/docs/agent-customization/mcp-servers).

</details>

<details>
<summary><strong>Windsurf</strong></summary>

Thêm cấu hình ở [Bắt đầu nhanh](#bắt-đầu-nhanh) vào `~/.codeium/windsurf/mcp_config.json`, rồi làm mới danh sách MCP server.

</details>

<details>
<summary><strong>Codex CLI</strong></summary>

```bash
codex mcp add discord --env DISCORD_TOKEN=YOUR_BOT_TOKEN -- npx -y @pasympa/discord-mcp
```

</details>

<details>
<summary><strong>Cline</strong></summary>

Mở **MCP Servers**, chọn **Configure**, rồi thêm cấu hình ở [Bắt đầu nhanh](#bắt-đầu-nhanh) vào `cline_mcp_settings.json`.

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

Để đính kèm file cục bộ theo `path`, hãy nhớ rằng đường dẫn là của container. Mount thư mục, chẳng hạn `-v /home/me/discord-uploads:/uploads:ro` đặt trước tên image, rồi truyền `-e DISCORD_UPLOAD_DIRS` với giá trị `/uploads`. Image chạy dưới user 1001, user này phải đọc được các file.

</details>

<details>
<summary><strong>Từ mã nguồn</strong></summary>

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

Bạn cũng có thể đặt `DISCORD_TOKEN=YOUR_BOT_TOKEN` trong file `.env` ở thư mục mà client khởi chạy server; server nạp file này khi khởi động.

</details>

## Client từ xa qua HTTP

OpenAI Responses API, Codex và n8n có thể truy cập một MCP server bằng URL thay vì tự khởi chạy nó. Với các client này, server có thể chạy như một endpoint Streamable HTTP, được bảo vệ bằng một bearer token tĩnh:

```bash
export DISCORD_TOKEN=YOUR_BOT_TOKEN
export DISCORD_MCP_HTTP_TOKEN="$(openssl rand -hex 32)"
DISCORD_MCP_TRANSPORT=http npx -y @pasympa/discord-mcp
```

Endpoint là `http://127.0.0.1:3000/mcp`. Mọi request phải mang header `Authorization: Bearer <DISCORD_MCP_HTTP_TOKEN>`. Toolset, chế độ chỉ-đọc và `DISCORD_ALLOWED_GUILDS` áp dụng giống như trên stdio.

Token này là tĩnh: không có OAuth, nên chế độ này nằm ngoài đặc tả ủy quyền của MCP. ChatGPT connector cần OAuth 2.1 hoặc Secure MCP Tunnel của OpenAI, vì vậy chế độ này không dành cho ChatGPT.

Trong Docker, server phải lắng nghe trên `0.0.0.0` bên trong container. Chỉ publish cổng trên loopback của máy host:

```bash
docker run --rm -p 127.0.0.1:3000:3000 \
  -e DISCORD_TOKEN -e DISCORD_MCP_HTTP_TOKEN \
  -e DISCORD_MCP_TRANSPORT=http -e DISCORD_MCP_HTTP_HOST=0.0.0.0 \
  pasympa/discord-mcp:latest
```

<details>
<summary><strong>OpenAI Responses API</strong></summary>

Các lệnh gọi đến từ máy chủ của OpenAI, nên endpoint phải truy cập được qua HTTPS công khai, phía sau một reverse proxy hoặc một tunnel. OpenAI không lưu lại các header: hãy gửi chúng kèm mỗi request.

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

Với `require_approval` này, chỉ các tool được đánh dấu `readOnlyHint: true` chạy mà không cần phê duyệt. Xem [hướng dẫn MCP của OpenAI](https://developers.openai.com/api/docs/guides/tools-connectors-mcp).

</details>

<details>
<summary><strong>Codex</strong></summary>

Codex chạy trên máy của bạn, nên URL cục bộ dùng được. Trong `~/.codex/config.toml`:

```toml
[mcp_servers.discord]
url = "http://127.0.0.1:3000/mcp"
bearer_token_env_var = "DISCORD_MCP_HTTP_TOKEN"
```

Hoặc chạy `codex mcp add discord --url http://127.0.0.1:3000/mcp --bearer-token-env-var DISCORD_MCP_HTTP_TOKEN`. Codex đọc token từ biến đó trong môi trường của chính nó. Xem [tài liệu MCP của Codex](https://learn.chatgpt.com/docs/extend/mcp).

</details>

<details>
<summary><strong>n8n</strong></summary>

Thêm một node **MCP Client Tool** vào AI Agent:

- **Endpoint**: `http://127.0.0.1:3000/mcp`
- **Server Transport**: HTTP Streamable
- **Authentication**: Header Auth, với một credential có **Name** là `Authorization` và **Value** là `Bearer YOUR_DISCORD_MCP_HTTP_TOKEN`

Khi n8n chạy trong Docker, `127.0.0.1` chính là container của n8n. Hãy chạy server trong một container cùng mạng Docker, dùng `http://CONTAINER_NAME:3000/mcp` làm endpoint, và thêm tên container vào `DISCORD_MCP_HTTP_ALLOWED_HOSTS`. n8n Cloud cần một URL HTTPS công khai. Xem [tài liệu n8n MCP Client Tool](https://docs.n8n.io/integrations/builtin/cluster-nodes/sub-nodes/n8n-nodes-langchain.toolmcp/).

</details>

### Bảo mật khi chạy qua HTTP

- **Địa chỉ bind.** Mặc định `127.0.0.1` chỉ nhận kết nối từ chính máy này. Chỉ dùng `0.0.0.0` bên trong container, với cổng được publish trên `127.0.0.1`.
- **Token.** Dùng ít nhất 32 ký tự: `openssl rand -hex 32` cho ra 64. Bất kỳ ai nắm giữ nó đều hành động như bot của bạn, với cùng toolset, chế độ chỉ-đọc và danh sách cho phép. Để đổi token, hãy khởi động lại server với giá trị mới.
- **HTTPS.** Server nói HTTP thuần. Để truy cập từ máy khác, hãy đặt nó sau một reverse proxy hoặc một tunnel có kết thúc TLS. Tuyệt đối không publish cổng ra Internet: token sẽ đi qua mạng dưới dạng văn bản thuần.
- **Host được phép.** Một request cần có `Host` là `localhost`, `127.0.0.1`, `[::1]` hoặc một tên nằm trong `DISCORD_MCP_HTTP_ALLOWED_HOSTS`. Mọi request có header `Origin` đều bị từ chối, nên một trang web không thể truy cập server, kể cả qua DNS rebinding. nginx mặc định chuyển tiếp địa chỉ upstream của nó, và địa chỉ này hợp lệ. Caddy chuyển tiếp hostname công khai: hãy liệt kê nó.
- **Stateless.** Mỗi POST tới `/mcp` đứng độc lập, còn GET và DELETE trả về `405`. Nếu client ngắt kết nối giữa chừng một lệnh gọi, thao tác trên Discord vẫn hoàn tất, nên việc thử lại có thể lặp lại một thao tác ghi.
- **File cục bộ.** Qua HTTP, `path` của file bị từ chối kể cả khi đã đặt `DISCORD_UPLOAD_DIRS`. Nếu không, mọi người giữ token đều có thể đăng bất kỳ file nào trong các thư mục đó lên Discord. Đặt `DISCORD_UPLOAD_OVER_HTTP=true` để cho phép. Dữ liệu `data` dạng base64 dùng được trong cả hai trường hợp.

## Cấu hình

| Biến                             | Mặc định    | Mô tả                                                                                                                                                                                                                                                                            |
| -------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DISCORD_TOKEN`                  | không có    | **Bắt buộc.** Token của bot.                                                                                                                                                                                                                                                     |
| `DISCORD_MCP_TOOLSETS`           | `all`       | Các toolset cần mở, phân tách bằng dấu phẩy (xem [Chỉ mở những gì bạn cần](#chỉ-mở-những-gì-bạn-cần)). Không đặt, để trống hoặc `all` sẽ mở mọi tool.                                                                                                                            |
| `DISCORD_MCP_READ_ONLY`          | `false`     | Đặt `true` để chỉ mở các tool được đánh dấu `readOnlyHint: true`. Chấp nhận true/false, 1/0, yes/no hoặc on/off; giá trị khác sẽ khiến server dừng khi khởi động.                                                                                                                |
| `DISCORD_MCP_CONFIRM`            | `true`      | Đặt `false` để ngừng hỏi bạn xác nhận khi gọi với `dry_run: false` sáu tool mặc định chạy thử (xem [An toàn](#an-toàn)). Chấp nhận true/false, 1/0, yes/no hoặc on/off; giá trị khác sẽ khiến server dừng khi khởi động.                                                         |
| `DISCORD_ALLOWED_GUILDS`         | tất cả      | Các guild ID server được phép tác động, phân tách bằng dấu phẩy. Lệnh gọi nhắm tới guild khác đều bị từ chối, dù được chỉ định bằng guild ID, channel ID, thread ID, webhook hay mã lời mời. Các tool DM từ chối người dùng không phải thành viên của guild nào trong danh sách. |
| `DISCORD_MESSAGE_CONTENT`        | `true`      | Đặt `false` để ngừng xin privileged intent Message Content khi kết nối.                                                                                                                                                                                                          |
| `DISCORD_GUILD_MEMBERS`          | `true`      | Đặt `false` để ngừng xin privileged intent Server Members khi kết nối.                                                                                                                                                                                                           |
| `DISCORD_UPLOAD_DIRS`            | không có    | Các thư mục tuyệt đối mà tool gửi tin được phép đính kèm file cục bộ, theo `path`, phân tách bằng `:` (`;` trên Windows). Khi không đặt, `path` bị từ chối, còn `data` dạng base64 vẫn dùng được. Một mục tương đối hoặc thư mục gốc sẽ khiến server dừng khi khởi động.         |
| `DISCORD_MCP_TRANSPORT`          | `stdio`     | `stdio`, hoặc `http` để phục vụ Streamable HTTP (xem [Client từ xa qua HTTP](#client-từ-xa-qua-http)). Mọi giá trị khác sẽ khiến server dừng khi khởi động.                                                                                                                      |
| `DISCORD_MCP_HTTP_TOKEN`         | không có    | **Bắt buộc ở chế độ http.** Bearer token mà mọi request phải mang: ít nhất 32 ký tự thuộc bảng chữ b64token của RFC 6750 (chữ cái, chữ số, `-._~+/`, dấu `=` ở cuối), khác với `DISCORD_TOKEN`.                                                                                  |
| `DISCORD_MCP_HTTP_HOST`          | `127.0.0.1` | Địa chỉ lắng nghe ở chế độ http.                                                                                                                                                                                                                                                 |
| `DISCORD_MCP_HTTP_PORT`          | `3000`      | Cổng lắng nghe ở chế độ http.                                                                                                                                                                                                                                                    |
| `DISCORD_MCP_HTTP_ALLOWED_HOSTS` | không có    | Các hostname, không kèm cổng, phân tách bằng dấu phẩy, được chấp nhận trong header `Host` ngoài `localhost`, `127.0.0.1` và `[::1]`, chẳng hạn tên công khai mà reverse proxy chuyển tiếp.                                                                                       |
| `DISCORD_UPLOAD_OVER_HTTP`       | `false`     | Đặt `true` để cho client HTTP đính kèm file từ `DISCORD_UPLOAD_DIRS` (xem [Bảo mật khi chạy qua HTTP](#bảo-mật-khi-chạy-qua-http)). Chấp nhận true/false, 1/0, yes/no hoặc on/off; giá trị khác sẽ khiến server dừng khi khởi động.                                              |

Các cờ intent chỉ thay đổi những gì bot xin khi kết nối. Xin một privileged intent chưa được bật trong Developer Portal sẽ đóng kết nối với mã `4014`; đặt cờ thành `false` để vẫn kết nối được. Những gì tool đọc được do các công tắc trong portal quyết định: mọi tin nhắn đều được lấy qua REST API, và Discord chỉ kiểm soát nó bằng thiết lập trong portal. Khi Message Content tắt trong portal, nội dung tin nhắn trả về rỗng (`content`, `embeds`, `attachments`), trừ tin nhắn của chính bot, DM và tin nhắn có nhắc đến bot; khi Server Members tắt, việc liệt kê thành viên sẽ thất bại.

### Tùy chọn dòng lệnh

Từ bản 2.7.0, một số thiết lập cũng có dạng tùy chọn dòng lệnh, dành cho các client và catalog truyền được đối số nhưng không truyền được các biến này. Tùy chọn trên dòng lệnh ghi đè biến tương ứng, trên cả stdio lẫn HTTP. Các bản cũ hơn bỏ qua đối số: trên 2.6.x, `--read-only` vẫn mở các tool ghi.

| Tùy chọn             | Ghi đè                  | Mô tả                                                                                                                                                                                                                      |
| -------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--toolsets <list>`  | `DISCORD_MCP_TOOLSETS`  | Các toolset cần mở, phân tách bằng dấu phẩy, hoặc `all`. Cũng viết được `--toolsets=<list>`. Tên không tồn tại, danh sách rỗng hoặc `--toolsets` lần hai sẽ khiến server dừng khi khởi động.                               |
| `--read-only`        | `DISCORD_MCP_READ_ONLY` | Chỉ mở các tool được đánh dấu `readOnlyHint: true`, bất kể biến đang giữ giá trị nào.                                                                                                                                      |
| `--no-guild-members` | `DISCORD_GUILD_MEMBERS` | Từ bản 2.8.0; bản 2.7.x sẽ dừng ngay khi khởi động nếu gặp tùy chọn này. Kết nối mà không xin privileged intent Server Members, bất kể biến đang giữ giá trị nào, dành cho bot đang tắt intent này trong Developer Portal. |
| `--help`             | không có                | In cách dùng ra stderr rồi thoát. Cũng viết được `-h`.                                                                                                                                                                     |

Các tùy chọn đặt sau tên package trong `args`, còn token vẫn nằm trong `env`:

```json
"command": "npx",
"args": ["-y", "@pasympa/discord-mcp", "--toolsets", "discovery,messages", "--read-only"],
"env": { "DISCORD_TOKEN": "YOUR_BOT_TOKEN" }
```

Catalog ghim phiên bản cần 2.7.0 trở lên, chẳng hạn `npx -y @pasympa/discord-mcp@2.7.0 --toolsets discovery,messages`. Mọi đối số khác sẽ khiến server dừng khi khởi động và liệt kê các tùy chọn được hỗ trợ.

## Tool

109 tool trong 15 toolset. Mỗi tool tự ghi rõ quyền cần có, tác dụng phụ và dạng dữ liệu trả về trong phần mô tả của nó.

<details>
<summary><strong>Discovery</strong> (5 tool)</summary>

| Tool                           | Mô tả                                                                              |
| ------------------------------ | ---------------------------------------------------------------------------------- |
| `discord_list_guilds`          | Liệt kê mọi máy chủ mà bot đang kết nối                                            |
| `discord_get_guild_info`       | Lấy thông tin chi tiết của guild (tên, thành viên, kênh, role, boost)              |
| `discord_list_channels`        | Liệt kê mọi kênh trong một guild, nhóm theo danh mục                               |
| `discord_find_channel_by_name` | Tìm kênh theo tên (khớp một phần)                                                  |
| `discord_get_channel_info`     | Lấy cài đặt của một kênh hoặc thread (chủ đề, slowmode, NSFW, giới hạn người dùng) |

</details>

<details>
<summary><strong>Messages</strong> (23 tool)</summary>

| Tool                              | Mô tả                                                     |
| --------------------------------- | --------------------------------------------------------- |
| `discord_read_messages`           | Đọc tin nhắn, lật ngược dần lịch sử                       |
| `discord_send_message`            | Gửi tin nhắn văn bản, có thể kèm file                     |
| `discord_reply_message`           | Trả lời một tin nhắn cụ thể, có thể kèm file              |
| `discord_edit_message`            | Sửa tin nhắn do bot gửi                                   |
| `discord_delete_message`          | Xóa một tin nhắn cụ thể                                   |
| `discord_add_reaction`            | Thêm emoji reaction vào tin nhắn                          |
| `discord_remove_reactions`        | Xóa reaction (tất cả, theo emoji hoặc theo người dùng)    |
| `discord_get_reactions`           | Liệt kê người dùng đã react bằng một emoji cụ thể         |
| `discord_create_thread`           | Tạo thread công khai hoặc riêng tư                        |
| `discord_add_thread_member`       | Thêm thành viên vào thread                                |
| `discord_remove_thread_member`    | Xóa thành viên khỏi thread                                |
| `discord_list_channel_threads`    | Liệt kê các thread của một kênh văn bản, có phân trang    |
| `discord_bulk_delete_messages`    | Xóa tối đa 100 tin nhắn theo ID, sau khi xem trước        |
| `discord_send_embed`              | Gửi embed đầy đủ tùy chọn, có thể kèm file                |
| `discord_edit_embed`              | Sửa embed do bot gửi trước đó                             |
| `discord_send_multiple_embeds`    | Gửi tối đa 10 embed trong một tin nhắn, có thể kèm file   |
| `discord_pin_message`             | Ghim hoặc bỏ ghim một tin nhắn                            |
| `discord_get_message_attachments` | Liệt kê file đính kèm của một tin nhắn kèm URL tải về     |
| `discord_fetch_pinned_messages`   | Liệt kê các tin nhắn đã ghim của một kênh, có phân trang  |
| `discord_search_messages`         | Tìm tin nhắn theo từ khóa (100 tin gần nhất)              |
| `discord_search_guild_messages`   | Tìm trên mọi kênh bằng chỉ mục tìm kiếm của Discord       |
| `discord_crosspost_message`       | Đăng một tin nhắn tới những người theo dõi kênh thông báo |
| `discord_forward_message`         | Chuyển tiếp một tin nhắn sang kênh khác                   |

</details>

<details>
<summary><strong>Polls</strong> (4 tool)</summary>

| Tool                       | Mô tả                                                |
| -------------------------- | ---------------------------------------------------- |
| `discord_create_poll`      | Tạo poll gốc với tối đa 10 đáp án                    |
| `discord_get_poll_results` | Đọc câu hỏi, đáp án và số phiếu hiện tại của poll    |
| `discord_end_poll`         | Kết thúc poll ngay thay vì chờ hết hạn               |
| `discord_get_poll_voters`  | Liệt kê người đã bỏ phiếu cho một đáp án, theo trang |

</details>

<details>
<summary><strong>Channels</strong> (7 tool)</summary>

| Tool                                  | Mô tả                                                   |
| ------------------------------------- | ------------------------------------------------------- |
| `discord_create_channel`              | Tạo kênh văn bản, kênh thoại hoặc danh mục              |
| `discord_delete_channel`              | Xóa một kênh                                            |
| `discord_edit_channel`                | Sửa tên, chủ đề, slowmode, cờ NSFW, giới hạn người dùng |
| `discord_move_channel`                | Chuyển kênh vào/ra khỏi một danh mục                    |
| `discord_clone_channel`               | Nhân bản kênh cùng các quyền của nó                     |
| `discord_set_channel_position`        | Đặt vị trí hiển thị trong một danh mục                  |
| `discord_follow_announcement_channel` | Theo dõi một kênh thông báo                             |

</details>

<details>
<summary><strong>Channel permissions</strong> (7 tool)</summary>

| Tool                                | Mô tả                                                   |
| ----------------------------------- | ------------------------------------------------------- |
| `discord_lock_channel_permissions`  | Đồng bộ quyền với danh mục cha                          |
| `discord_get_channel_permissions`   | Liệt kê mọi permission overwrite trên một kênh          |
| `discord_set_role_permission`       | Cho phép/từ chối quyền của một role trên một kênh       |
| `discord_set_member_permission`     | Cho phép/từ chối quyền của một thành viên trên một kênh |
| `discord_reset_channel_permissions` | Xóa mọi overwrite (đặt lại về kế thừa)                  |
| `discord_copy_permissions`          | Sao chép overwrite từ kênh này sang kênh khác           |
| `discord_audit_permissions`         | Kiểm toán đầy đủ quyền của mọi kênh                     |

</details>

<details>
<summary><strong>Members</strong> (11 tool)</summary>

| Tool                      | Mô tả                                                          |
| ------------------------- | -------------------------------------------------------------- |
| `discord_list_members`    | Liệt kê thành viên của guild cùng role của họ                  |
| `discord_get_member_info` | Thông tin chi tiết của thành viên (role, quyền, ngày tham gia) |
| `discord_search_members`  | Tìm thành viên theo username hoặc nickname                     |
| `discord_set_nickname`    | Đặt hoặc xóa nickname của một thành viên                       |
| `discord_kick_member`     | Kick một thành viên                                            |
| `discord_ban_member`      | Ban một thành viên (có thể xóa các tin nhắn gần đây)           |
| `discord_unban_member`    | Bỏ ban một người dùng                                          |
| `discord_bulk_ban`        | Ban nhiều người dùng cùng lúc (chống raid)                     |
| `discord_list_bans`       | Liệt kê mọi người dùng bị ban                                  |
| `discord_timeout_member`  | Timeout một thành viên (0 để gỡ)                               |
| `discord_prune_members`   | Loại các thành viên không hoạt động (có chạy thử)              |

</details>

<details>
<summary><strong>Roles</strong> (11 tool)</summary>

| Tool                        | Mô tả                                                |
| --------------------------- | ---------------------------------------------------- |
| `discord_list_roles`        | Liệt kê mọi role kèm quyền và số thành viên          |
| `discord_create_role`       | Tạo một role mới                                     |
| `discord_edit_role`         | Sửa role (tên, màu, quyền, hoist, mentionable)       |
| `discord_delete_role`       | Xóa một role                                         |
| `discord_add_role`          | Gán role cho một thành viên                          |
| `discord_remove_role`       | Gỡ role khỏi một thành viên                          |
| `discord_bulk_add_role`     | Gán role cho tối đa 50 thành viên, sau khi xem trước |
| `discord_bulk_remove_role`  | Gỡ role khỏi tối đa 50 thành viên, sau khi xem trước |
| `discord_get_role_members`  | Liệt kê mọi thành viên có một role cụ thể            |
| `discord_set_role_position` | Đổi vị trí của role trong thứ bậc                    |
| `discord_set_role_icon`     | Đặt biểu tượng tùy chỉnh hoặc emoji unicode cho role |

</details>

<details>
<summary><strong>Forums</strong> (10 tool)</summary>

| Tool                           | Mô tả                                            |
| ------------------------------ | ------------------------------------------------ |
| `discord_get_forum_channels`   | Liệt kê mọi kênh forum trong một guild           |
| `discord_create_forum_channel` | Tạo một kênh forum mới                           |
| `discord_create_forum_post`    | Tạo bài đăng forum (file là tùy chọn)            |
| `discord_get_forum_post`       | Lấy chi tiết và các tin nhắn của một bài đăng    |
| `discord_list_forum_threads`   | Liệt kê các thread (đang hoạt động + đã lưu trữ) |
| `discord_reply_to_forum`       | Trả lời một bài đăng (file là tùy chọn)          |
| `discord_delete_forum_post`    | Xóa một thread forum                             |
| `discord_get_forum_tags`       | Lấy các tag hiện có                              |
| `discord_set_forum_tags`       | Đặt/cập nhật tag cho một forum                   |
| `discord_update_forum_post`    | Cập nhật tiêu đề, trạng thái lưu trữ, khóa, tag  |

</details>

<details>
<summary><strong>Webhooks</strong> (8 tool)</summary>

| Tool                             | Mô tả                                          |
| -------------------------------- | ---------------------------------------------- |
| `discord_create_webhook`         | Tạo webhook trên một kênh                      |
| `discord_send_webhook_message`   | Gửi qua webhook (username/avatar, embed, file) |
| `discord_edit_webhook`           | Sửa tên, avatar hoặc kênh của webhook          |
| `discord_delete_webhook`         | Xóa một webhook                                |
| `discord_list_webhooks`          | Liệt kê webhook của một kênh hoặc guild        |
| `discord_edit_webhook_message`   | Sửa tin nhắn do webhook gửi                    |
| `discord_delete_webhook_message` | Xóa tin nhắn do webhook gửi                    |
| `discord_fetch_webhook_message`  | Lấy một tin nhắn cụ thể của webhook            |

</details>

<details>
<summary><strong>Scheduled events</strong> (7 tool)</summary>

| Tool                             | Mô tả                                              |
| -------------------------------- | -------------------------------------------------- |
| `discord_list_scheduled_events`  | Liệt kê mọi sự kiện đã lên lịch trong một guild    |
| `discord_get_scheduled_event`    | Lấy thông tin chi tiết của một sự kiện đã lên lịch |
| `discord_create_scheduled_event` | Tạo sự kiện thoại, stage hoặc bên ngoài            |
| `discord_edit_scheduled_event`   | Sửa một sự kiện đã lên lịch                        |
| `discord_delete_scheduled_event` | Xóa một sự kiện đã lên lịch                        |
| `discord_get_event_subscribers`  | Lấy những người đã đánh dấu "Interested"           |
| `discord_create_event_invite`    | Tạo lời mời gắn với một sự kiện                    |

</details>

<details>
<summary><strong>Direct messages</strong> (7 tool)</summary>

| Tool                    | Mô tả                                              |
| ----------------------- | -------------------------------------------------- |
| `discord_send_dm`       | Gửi tin nhắn trực tiếp cho người dùng theo user ID |
| `discord_send_dm_embed` | Gửi embed trong DM cho một người dùng              |
| `discord_read_dms`      | Đọc lịch sử tin nhắn của một cuộc trò chuyện DM    |
| `discord_reply_dm`      | Trả lời một tin nhắn DM cụ thể                     |
| `discord_edit_dm`       | Sửa một DM đã gửi trước đó (văn bản)               |
| `discord_edit_dm_embed` | Sửa embed của một DM đã gửi trước đó               |
| `discord_delete_dm`     | Xóa một tin nhắn DM                                |

</details>

<details>
<summary><strong>Invites</strong> (5 tool)</summary>

| Tool                           | Mô tả                                          |
| ------------------------------ | ---------------------------------------------- |
| `discord_list_invites`         | Liệt kê mọi lời mời đang hoạt động trong guild |
| `discord_list_channel_invites` | Liệt kê lời mời của một kênh cụ thể            |
| `discord_get_invite`           | Lấy thông tin về một lời mời theo mã           |
| `discord_create_invite`        | Tạo liên kết mời cho một kênh                  |
| `discord_delete_invite`        | Thu hồi một lời mời                            |

</details>

<details>
<summary><strong>Moderation, screening và stats</strong> (4 tool)</summary>

| Tool                                  | Mô tả                                                  |
| ------------------------------------- | ------------------------------------------------------ |
| `discord_get_audit_log`               | Lấy nhật ký kiểm toán của guild                        |
| `discord_get_membership_screening`    | Lấy biểu mẫu membership screening                      |
| `discord_update_membership_screening` | Cập nhật quy tắc screening cho thành viên mới          |
| `discord_get_server_stats`            | Thống kê máy chủ: thành viên, kênh, role, cấp độ boost |

</details>

## Xử lý sự cố

- **Mọi lệnh gọi đều thất bại với `Used disallowed intents` (mã đóng `4014`).** Bot xin một privileged intent đang tắt trong Developer Portal. Hãy bật Server Members và Message Content ở đó, hoặc đặt `DISCORD_GUILD_MEMBERS=false` (hoặc truyền `--no-guild-members`) / `DISCORD_MESSAGE_CONTENT=false`.
- **Tin nhắn trả về với nội dung rỗng.** Message Content đang tắt trong portal. Hãy bật nó; chỉ đặt cờ thì không thay đổi những gì REST API trả về.
- **Một lệnh đọc thất bại với thông báo "lacks the Read Message History permission".** Khi thiếu quyền này, Discord trả về danh sách rỗng chứ không báo lỗi, nên các tool đọc báo thiếu quyền thay vì báo một kênh trống. Hãy cấp quyền trong kênh, hoặc trong kênh cha của một thread.
- **`Missing Access` hoặc `Missing Permissions`.** Bot không thấy được kênh, hoặc role hay thành viên đích nằm trên role cao nhất của bot. Kiểm tra các overwrite bằng `discord_get_channel_permissions`.
- **Tìm ID.** Bật **Developer Mode** trong Discord (Settings, Advanced), rồi nhấp chuột phải vào một máy chủ, kênh hoặc người dùng và chọn **Copy ID**.

## Dự án liên quan

- [Discord MCP by Orygn](https://github.com/OrygnsCode/discord-mcp) là một MCP server khác cho Discord. Một hành động rủi ro cần sự xác nhận gắn với chính hành động đó, và các thay đổi cấu trúc có thể được hoàn tác. Nó cũng chạy dưới dạng dịch vụ lưu trữ sẵn là [Orygn](https://gg.orygn.tech): bạn kết nối Claude hoặc ChatGPT và đăng nhập bằng Discord, không cần tự chạy bot riêng.

## Đóng góp

Mọi đóng góp đều được hoan nghênh. [CONTRIBUTING.md](CONTRIBUTING.md) nói về cách tổ chức module, tiêu chuẩn chất lượng của định nghĩa tool và quy trình phát hành. Hãy báo cáo lỗ hổng bảo mật theo hướng dẫn trong [SECURITY.md](SECURITY.md).

## Giấy phép

MIT, xem [LICENSE](../../LICENSE). discord-mcp là một dự án mã nguồn mở độc lập, không liên kết với hay được Discord Inc. bảo trợ.

Biểu tượng VS Code và VS Code Insiders: [Codicons](https://github.com/microsoft/vscode-codicons) © Microsoft Corporation, cấp phép theo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
