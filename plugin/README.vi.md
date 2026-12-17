# discord-mcp

> Đây là bản dịch tiếng Việt của [README.md](README.md), dịch từ nội dung tiếng Anh trên `main` tại `a0876dc` (2026-12-15, sau v2.7.1). Bản tiếng Anh là bản gốc: nếu hai bản khác nhau, hãy theo bản tiếng Anh.

Quản trị và kiểm duyệt một máy chủ Discord từ Claude Code thông qua bot do bạn sở hữu. Plugin chạy server discord-mcp từ npm, được ghim theo phiên bản của plugin, và thêm hai skill.

Không liên kết với hay được Discord bảo trợ. Plugin này không phải plugin channel của Discord: nó không chuyển tin nhắn Discord vào phiên làm việc của bạn. Nó cung cấp cho Claude các tool để đọc và quản lý một máy chủ.

## Yêu cầu

- Claude Code. Các tool được nạp trong terminal, các tiện ích mở rộng IDE và tab Code của Claude Desktop. Trong Claude chat và Cowork, chỉ các skill được nạp.
- Node.js 22 trở lên, cho `npx`.
- Một bot Discord trong máy chủ của bạn. Tạo nó trong Discord Developer Portal và sao chép token. Bật các intent Server Members và Message Content ở đó nếu bạn cần danh sách thành viên và nội dung tin nhắn.

## Cài đặt

Trong một phiên Claude Code:

```text
/plugin install discord-mcp --marketplace PaSympa/discord-mcp
```

Claude Code thêm marketplace `pasympa` sau khi bạn xác nhận, rồi mở plugin để bạn cài. Việc này cần Claude Code 2.1.275 trở lên. Với phiên bản cũ hơn, hãy chạy `/plugin marketplace add PaSympa/discord-mcp`, rồi `/plugin install discord-mcp@pasympa`.

Sau đó nhập token của bot khi Claude Code hỏi. Claude Code lưu nó trong kho thông tin xác thực an toàn của hệ thống, không lưu trong `settings.json`. Nếu bạn bỏ qua câu hỏi đó, server sẽ tắt cho đến khi bạn đặt token.

Từ shell, `claude plugin install discord-mcp --marketplace PaSympa/discord-mcp` cài plugin mà không mở phiên làm việc (Claude Code 2.1.292 trở lên). Lệnh này không hỏi token: hãy đặt token như bên dưới.

Để đặt hoặc đổi token và các thiết lập khác, chạy `/plugin configure discord-mcp@pasympa`. Nếu bạn cài plugin từ một marketplace khác, hãy dùng tên marketplace đó thay cho `pasympa`. Hãy khởi động lại Claude Code sau khi đặt hoặc đổi token.

Các thiết lập:

- Toolsets: giới hạn các tool trong những lĩnh vực bạn cần, chẳng hạn `discovery,messages`.
- Read-only mode (chế độ chỉ-đọc): chỉ mở các tool không thay đổi gì.
- Confirm destructive calls (xác nhận các lệnh có tính hủy diệt): hỏi bạn trước khi gọi thật sáu tool mặc định chạy thử, khi Claude Code hỗ trợ form. Hãy tắt nó cho những lần chạy không có ai để trả lời, chẳng hạn `claude -p` mà không có hook `Elicitation`.
- Allowed guilds: từ chối mọi lệnh gọi nhắm tới một ID máy chủ bạn không liệt kê, và mọi DM gửi tới người dùng không phải thành viên của máy chủ nào trong danh sách.
- Intent Message Content và Server Members: tắt chúng nếu chúng đang tắt trong Developer Portal.
- Upload folders: cho phép các tool gửi tin đính kèm file từ những thư mục này theo path, chẳng hạn `/home/me/discord-uploads`. Để trống thì từ chối mọi path, còn file base64 vẫn dùng được.

Nếu bạn đã thêm discord-mcp bằng `claude mcp add`, hãy xóa mục đó. Nếu không, mọi tool sẽ bị nạp hai lần.

## Skill

- `/discord-mcp:channel-digest` tóm tắt một kênh, thread hoặc forum: các chủ đề, quyết định, câu hỏi còn mở và những tin nhắn cần kiểm duyệt viên xử lý. Nó chỉ đăng bản tóm tắt sau khi bạn duyệt nội dung.
- `/discord-mcp:moderation-sweep` rà soát một kênh để tìm spam, lừa đảo, raid và lạm dụng, rồi đề xuất các hành động được đánh số. Không có gì được áp dụng trước khi bạn duyệt, và các hành động hàng loạt được chạy thử trước.

## Prompt ví dụ

- "Tóm tắt những gì đã xảy ra trong #support tuần này và liệt kê các câu hỏi chưa ai trả lời."
- "Một đợt spam vừa tấn công #general. Cho tôi xem trước việc dọn dẹp, rồi xóa nó đi."
- "Cho tôi xem mọi role có Administrator và mọi kênh mà @everyone bị từ chối View Channel."
- "Lên lịch một buổi gặp cộng đồng vào 8 giờ tối thứ Sáu tuần sau và thông báo trong #announcements."

## Dữ liệu và quyền riêng tư

Server chạy trên máy của bạn. Nó kết nối tới Discord API bằng token của bot và không gửi gì cho người bảo trì: không có telemetry, không có analytics. Nó không ghi gì xuống đĩa. Nó chỉ đọc một file nằm trong các Upload folders bạn đã đặt, khi một tool gửi tin chỉ định file đó.

Nó cũng truy cập hai nơi khác. Khi khởi chạy, `npx` tải package đã được ghim từ npm. Biểu tượng role, avatar webhook hoặc ảnh bìa sự kiện được cung cấp bằng URL sẽ được tải từ URL đó, rồi tải lên Discord. Plugin khai báo `discord.com`, `*.discord.gg` và `registry.npmjs.org` trong `network.hosts`, nhưng không khai báo host của các URL đó, vì bạn là người chọn chúng.

Những gì Claude đọc từ Discord đi vào cuộc trò chuyện của bạn và được gửi tới nhà cung cấp mô hình của bạn theo điều khoản riêng của họ. Chi tiết đầy đủ: [chính sách quyền riêng tư](https://pasympa.github.io/discord-mcp/privacy/).

## An toàn

Bot chỉ làm được những gì quyền Discord của nó cho phép. Xóa hàng loạt, ban hàng loạt, thêm và gỡ role hàng loạt, loại thành viên không hoạt động và xóa kênh đều chạy thử trừ khi bạn xác nhận. Khi Claude Code hiển thị được form, một lệnh gọi thật tới một trong số đó cũng hỏi bạn xác nhận trong form trước, trừ khi bạn tắt Confirm destructive calls. Mọi tool đều khai báo nó là chỉ-đọc hay có tính hủy diệt.

## Liên kết

- Tài liệu: https://pasympa.github.io/discord-mcp/
- Mã nguồn và danh sách tool đầy đủ: https://github.com/PaSympa/discord-mcp
- Issue: https://github.com/PaSympa/discord-mcp/issues
- Giấy phép: MIT
