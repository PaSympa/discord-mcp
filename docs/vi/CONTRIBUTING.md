# Đóng góp

> Đây là bản dịch tiếng Việt của [CONTRIBUTING.md](../../CONTRIBUTING.md), dịch từ nội dung tiếng Anh trên `main` tại `a0876dc` (2026-12-15, sau v2.7.1). Bản tiếng Anh là bản gốc: nếu hai bản khác nhau, hãy theo bản tiếng Anh. Phần mã, lệnh, tên file và tên biến được giữ nguyên.

Cảm ơn bạn đã quan tâm đến việc đóng góp cho discord-mcp!

## Thêm một tool mới

1. Tạo một file mới trong `src/tools/` (ví dụ `myfeature.ts`)
2. Dựng nó bằng các mục `defineTool` được gom lại bởi `defineModule([...])`, và `export default` kết quả
3. Thêm nó vào `allToolsets` trong `src/tools/index.ts`; khóa của nó trở thành tên trong `DISCORD_MCP_TOOLSETS`
4. Cập nhật `README.md` (các bảng tool, số lượng, danh sách toolset)
5. Với một toolset mới, hãy thêm cho nó một `label` và một `blurb` trong `site/content.json`, nếu không bước build site sẽ lỗi, và thêm tên của nó vào phần mô tả `DISCORD_MCP_TOOLSETS` của cả hai package trong `server.json`. `npm test` kiểm tra cả hai

### Cấu trúc module tool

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

### Quy ước

- `schema` của zod là nguồn sự thật duy nhất: nó sinh ra `inputSchema` được công bố và kiểm tra hợp lệ các đối số trước khi `handle` chạy: không kiểm tra thủ công, không ép kiểu bằng `as`
- Dùng lại các trường dùng chung trong `define.ts`: `snowflake`, `guildId` (áp dụng `DISCORD_ALLOWED_GUILDS`), `intIn(min, max)` cho số nguyên có giới hạn, `textUpTo(max)` cho văn bản có giới hạn (không dùng `z.string().max(n)`, vì zod 4.3 đếm theo đơn vị UTF-16), `messageText` cho nội dung một tin nhắn (2000 ký tự), `httpUrl` cho URL chỉ chấp nhận http(s); đầu vào của embed lấy từ `embedFieldsShape` trong `src/embeds.ts`
- Phân giải kênh qua `getTextChannel` / `getGuildChannel` / `fetchChannelChecked` từ `client.ts`, không bao giờ gọi trực tiếp `discord.channels.fetch`, để danh sách guild được phép luôn được áp dụng tập trung
- Các tool đọc khai báo một `outputSchema` (gốc là object: bọc mảng thành `{ items: [...] }`) và trả về qua `structured(data)`, hàm này phát ra văn bản + `structuredContent` khớp nhau
- Thông báo thành công bắt đầu bằng `✅`; tên tool có tiền tố `discord_`

### Chất lượng định nghĩa tool

Mỗi định nghĩa tool phải xứng đáng với vị trí của nó: các bộ quét danh mục (như Glama) chấm điểm
tool có chất lượng _thấp nhất_ rất nặng, nên một định nghĩa sơ sài kéo cả điểm của server xuống.

- **Mô tả (description)**: câu nêu hành động + khi nào dùng nó thay cho các tool tương tự + quyền Discord
  cần có + tác dụng phụ / hành vi có tính hủy diệt + dữ liệu trả về.
- **Tham chiếu chéo**: mọi tool mà một mô tả nhắc đến phải nhắc ngược lại tool đó và nói khi nào nên
  dùng nó. Một tool không có tool lân cận nào dễ nhầm sẽ được đưa vào danh sách ngắn trong
  `test/registry.test.ts`, nơi kiểm tra cả hai quy tắc.
- **`annotations`**: đặt các gợi ý MCP: `readOnlyHint` (true cho thao tác chỉ đọc), `destructiveHint`
  (true cho delete/ban/prune và cho mọi thao tác ghi có thể làm mất trạng thái mà không tool nào khôi phục được),
  `idempotentHint` (true khi lặp lại cùng một lệnh gọi không có thêm tác dụng nào, kể cả khi lần lặp
  thất bại vì đối tượng đã biến mất hoặc đã ở sẵn trạng thái đó; theo đặc tả MCP:
  "calling the tool repeatedly with the same arguments will have no additional effect on its
  environment"), và `openWorldHint: true` (mọi tool đều gọi Discord API). Thêm một `title` ngắn.
- **Tham số**: cho mọi trường của schema một `.describe()` nêu định dạng và ràng buộc
  (ví dụ snowflake, khoảng giá trị, giá trị mặc định). Khi cùng các trường lặp lại ở nhiều tool, hãy tách
  chúng ra một shape dùng chung rồi spread vào (xem `embedFieldsShape` trong `src/embeds.ts`).

## Phát triển

```bash
npm install
npm run build
npm run dev       # build + run
npm run bundle    # after a build: packs discord-mcp.mcpb for Claude Desktop
npm run site      # after a build: renders the docs site into _site/
```

CI chạy `npm run lint`, `npm run format:check`, `npm run build` và `npm test` trên Node 22, 24 và 26, phiên bản mà image Docker chạy. Hãy chạy chúng trước khi mở pull request.

Site tài liệu tại https://pasympa.github.io/discord-mcp/ được sinh từ `README.md`, `site/content.json` và các định nghĩa tool. `.github/workflows/pages.yml` dựng lại và triển khai nó sau mỗi lần push lên `main`, nên một thay đổi đã merge ở README hoặc một tool sẽ xuất hiện ở đó mà không cần phát hành.

## Bản dịch

`README.md`, `CONTRIBUTING.md`, `SECURITY.md` và `plugin/README.md` là bản gốc bằng tiếng Anh. Bản dịch tiếng Việt và tiếng Pháp của ba file ở thư mục gốc nằm trong `docs/vi/` và `docs/fr/`; bản dịch của `plugin/README.md` là `plugin/README.vi.md` và `plugin/README.fr.md`. Mỗi bản dịch ghi ở đầu file phiên bản của nội dung tiếng Anh mà nó dịch từ đó. Site tài liệu chỉ đọc `README.md`. Một pull request thay đổi tài liệu tiếng Anh không bắt buộc phải cập nhật bản dịch.

Khi hai bản khác nhau thì bản tiếng Anh được ưu tiên.

## Pull Request

1. Fork repository
2. Tạo một nhánh tính năng (`git checkout -b feature/my-feature`)
3. Build và kiểm thử thay đổi của bạn
4. Commit với một thông điệp mô tả rõ (ví dụ `feat: add my-tool`)
5. Mở pull request vào `main`

## Phát hành (dành cho người bảo trì)

Phiên bản nằm trong năm file và luôn phải khớp nhau: `package.json`, `package-lock.json`, `server.json` (manifest của MCP Registry), `manifest.json` (manifest của bundle Claude Desktop) và `plugin/.claude-plugin/plugin.json` (plugin Claude Code, cũng ghim phiên bản npm mà nó chạy). Không bao giờ sửa chúng bằng tay. `main` chỉ nhận pull request, nên quy trình là:

```bash
git switch -c release/x.y.z main   # from an up-to-date main
npm version patch                  # or minor / major
git push -u origin release/x.y.z
```

`npm version` nâng phiên bản cả năm file (`server.json`, `manifest.json` và `plugin.json` thông qua lifecycle script `version` trong `scripts/sync-version.js`), commit, và tạo tag `vX.Y.Z` cục bộ. Hãy chắc chắn `CHANGELOG.md` có một mục cho phiên bản mới (commit nó trên nhánh nếu chưa có).

Mở một PR với nhãn `release`, nhãn mà `.github/release.yml` loại khỏi ghi chú phát hành được tạo tự động, và **merge nó bằng merge commit** (không squash hay rebase: commit được gắn tag phải nằm trong lịch sử của `main`). Khi đó plugin trên `main` ghim một phiên bản mà npm chưa có, nên việc cài đặt nó lỗi cho đến khi bản phát hành được publish. Hãy push tag ngay:

```bash
git push origin vX.Y.Z
```

Tag kích hoạt `.github/workflows/release.yml`, workflow này tự động làm mọi việc còn lại:

1. Dựng bundle Claude Desktop, `discord-mcp.mcpb`, bằng `npm run bundle`, rồi khởi động nó một lần bằng `scripts/check-bundle.mjs`. Một bundle hỏng sẽ chặn bản phát hành trước khi có gì được publish
2. Dừng sớm nếu tag không khớp với `package.json`, `server.json`, `manifest.json`, `plugin.json` và phiên bản npm mà plugin chạy
3. Lint, build, test, rồi publish lên npm qua trusted publishing (GitHub OIDC). Không lưu npm token nào: trusted publisher trên npmjs.com phải chỉ định `release.yml`
4. Đẩy các image Docker
5. Tạo GitHub Release và đính kèm `discord-mcp.mcpb` vào đó
6. Publish lên MCP Registry chính thức qua GitHub OIDC (không cần secret). Registry kéo image Docker đã gắn tag để kiểm tra mục OCI trong `server.json`. Mục bundle chỉ được thêm ở bước này: `scripts/registry-mcpb.mjs` tải asset công khai của bản phát hành và ghi lại sha256 của nó. `server.json` được commit không bao giờ liệt kê mục này. [GitHub MCP Registry](https://github.com/mcp) được tuyển chọn: một server mới được yêu cầu một lần trong [github/github-mcp-server#1257](https://github.com/github/github-mcp-server/discussions/1257), sau đó các phiên bản tiếp theo đồng bộ từ registry chính thức
7. Tua nhanh (fast-forward) nhánh `stable` tới commit được gắn tag, khi npm, Docker Hub và GitHub Release đã có phiên bản đó. Một tag tiền phát hành, chẳng hạn `v2.8.0-rc.1`, để nguyên `stable`

Nếu một job thất bại, chạy lại lượt chạy bằng `gh run rerun <run-id> --failed`. Khi npm đã có phiên bản, "Re-run all jobs" sẽ dừng ở `npm publish`, lệnh từ chối publish một phiên bản hai lần. Chạy lại toàn bộ cũng dựng một bundle mới với sha256 khác, vì file zip ghi lại thời điểm build. Bản phát hành giữ asset đầu tiên (`overwrite_files: false`), và bước registry băm chính file công khai đó.

Docker MCP Catalog dựng server từ `stable` và bám theo head của nó, nên `stable` chỉ được trỏ tới một commit đã phát hành. Job `advance-stable` di chuyển nó bằng một lệnh push thường, chỉ tua nhanh được. Nó không thay đổi gì khi `stable` đã ở sẵn trên tag, và nó thất bại thay vì lùi `stable` lại, như khi chạy lại một bản phát hành cũ hơn. GitHub cũng có thể từ chối lệnh push khi bản phát hành thay đổi một file trong `.github/workflows/`, vì token của workflow không có quyền `workflows`. Job này thất bại không làm lượt chạy chuyển sang đỏ. Cảnh báo `stable not moved` của nó nêu lý do và lệnh cần chạy bằng tay:

```bash
git push origin 'vX.Y.Z^{commit}:refs/heads/stable'
```

Các pull request chạm tới đầu vào của bundle chạy `.github/workflows/bundle.yml`. Workflow này dựng bundle, khởi động nó, kiểm tra manifest của nó và mục trong `server.json`, rồi tải `discord-mcp.mcpb` lên dưới dạng artifact để cài bằng tay. `mcp-publisher validate` chỉ kiểm tra hình dạng của mục. Registry gửi request HEAD tới URL của asset trong lúc `publish`, nên bản phát hành phải ở chế độ công khai trước đó.

Không chạy `npm publish` bằng tay: dù sao các lần publish từ máy cục bộ cũng bị chính sách 2FA của npm chặn.
