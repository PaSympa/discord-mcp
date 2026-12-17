# Chính sách bảo mật

> Đây là bản dịch tiếng Việt của [SECURITY.md](../../SECURITY.md), dịch từ nội dung tiếng Anh trên `main` tại `a0876dc` (2026-12-15, sau v2.7.1). Bản tiếng Anh là bản gốc: nếu hai bản khác nhau, hãy theo bản tiếng Anh.

## Báo cáo lỗ hổng bảo mật

Nếu bạn phát hiện một lỗ hổng bảo mật trong dự án này, vui lòng báo cáo một cách có trách nhiệm:

1. **Không** mở issue công khai trên GitHub
2. Dùng [GitHub Security Advisories](https://github.com/PaSympa/discord-mcp/security/advisories/new) (báo cáo riêng tư gửi tới người bảo trì)
3. Nêu mô tả lỗ hổng và các bước để tái hiện

## Bảo mật token của bot

- Không bao giờ commit token bot Discord của bạn vào hệ thống quản lý phiên bản
- Dùng biến môi trường hoặc file `.env` (đã nằm trong `.gitignore`)
- Đổi token ngay lập tức nếu nó từng bị lộ
- Chỉ cấp cho bot những quyền cần thiết cho trường hợp sử dụng của bạn

## Chế độ HTTP

Mặc định, server nói chuyện MCP qua stdio và không mở cổng nào. `DISCORD_MCP_TRANSPORT=http` bật thay vào đó một endpoint Streamable HTTP tại `/mcp`.

- Mọi request phải mang header `Authorization: Bearer <DISCORD_MCP_HTTP_TOKEN>`. Server không khởi động nếu thiếu token này, nếu token ngắn hơn 32 ký tự, hoặc nếu token bằng `DISCORD_TOKEN`. `openssl rand -hex 32` cho ra một token phù hợp. Bất kỳ ai nắm giữ nó đều hành động như bot của bạn.
- Mặc định server lắng nghe trên `127.0.0.1:3000`, chỉ nhận kết nối từ chính máy này.
- Một request cần có `Host` là `localhost`, `127.0.0.1`, `[::1]` hoặc một tên nằm trong `DISCORD_MCP_HTTP_ALLOWED_HOSTS`. Mọi request có header `Origin` đều bị từ chối, nên một trang web không thể truy cập server, kể cả qua DNS rebinding.
- Token này là tĩnh: không có OAuth. Server nói HTTP thuần. Tuyệt đối không publish cổng ra Internet. Để truy cập từ máy khác, hãy đặt nó sau một reverse proxy hoặc một tunnel có kết thúc TLS.
- `path` của một file cục bộ bị từ chối, kể cả khi đã đặt `DISCORD_UPLOAD_DIRS`, trừ khi có `DISCORD_UPLOAD_OVER_HTTP=true`. Nếu không, mọi người giữ token đều có thể đăng các file trong những thư mục đó lên Discord.

Chi tiết: mục [Bảo mật khi chạy qua HTTP](https://github.com/PaSympa/discord-mcp/blob/main/docs/vi/README.md#bảo-mật-khi-chạy-qua-http) trong README.

## File cục bộ

Mặc định server không đính kèm file nào từ đĩa. `DISCORD_UPLOAD_DIRS` liệt kê các thư mục mà tool gửi tin được phép đính kèm file, theo `path`.

- Một mục tương đối hoặc thư mục gốc của hệ thống file sẽ khiến server dừng khi khởi động. Một mục tương đối sẽ được phân giải theo thư mục mà client khởi chạy server.
- Một đường dẫn được kiểm tra đúng như được viết so với các thư mục trước khi truy cập đĩa, rồi kiểm tra lại sau khi các liên kết đã được phân giải. Một liên kết trỏ ra ngoài các thư mục sẽ bị từ chối.
- Không tồn tại, nằm ngoài, là một thư mục hay là liên kết trỏ ra ngoài: mọi lời từ chối đều giống hệt nhau, nên người gọi không thể dò đĩa.
- File được mở mà không đi theo liên kết. Sau đó server kiểm tra rằng đường dẫn thật của nó vẫn dẫn tới chính file đó, và đọc nó qua duy nhất descriptor ấy. Một file bị tráo sau lần kiểm tra sẽ không phải file được gửi.
- Cách mở không đi theo liên kết (no-follow) chỉ có trên POSIX. Windows không có cờ như vậy, nên ở đó bước kiểm tra sau khi mở là lớp bảo vệ duy nhất.
- Các file của một lệnh gọi cộng lại chỉ được dưới 1 MiB một chút. File lớn hơn bị từ chối trước khi được đọc. File rỗng bị từ chối.
- Chỉ liệt kê các thư mục dành để chia sẻ. Bất kỳ ai điều khiển các tool, kể cả prompt injection, đều có thể đăng mọi file trong đó.
- **Giới hạn.** Bất kỳ ai ghi được vào một thư mục đã liệt kê có thể khiến server gửi một file nằm ngoài thư mục đó. Hard link làm được điều này, và một thư mục bị tráo trong lúc đang gọi cũng vậy. Chỉ liệt kê các thư mục mà tiến trình không đáng tin không thể ghi vào.
