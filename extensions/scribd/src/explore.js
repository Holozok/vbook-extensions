load("config.js");

function execute() {
    return Response.success([
        {
            id: "huong_dan",
            title: "Hướng dẫn sử dụng",
            subtitle: "Dùng được cả khi có và không có tài khoản Scribd",
            type: "list",
            items: [
                { name: "Không có tài khoản", description: "Vẫn đọc được tài liệu công khai: dán link hoặc tìm bằng từ khoá." },
                { name: "Có tài khoản", description: "Tài liệu cần đăng nhập/Premium vẫn phải mở bằng tài khoản của bạn trên web." },
                { name: "1. Mở tài liệu bằng link hoặc ID", description: "ID là dãy số nằm ngay sau /document/ trong link, thường 9 chữ số. Dán cả link hoặc chỉ dãy số đó vào ô tìm kiếm rồi mở kết quả." },
                { name: "2. Trang bị mờ / báo cần đăng nhập", description: "Extension chỉ đọc được phần nội dung Scribd trả về không cần đăng nhập; tài liệu bị giới hạn hãy mở trên web bằng tài khoản của bạn." },
                { name: "3. Đọc và tải offline", description: "Mỗi trang của tài liệu là một chương \"Trang N\"; có thể tải cả tài liệu về để đọc offline." },
            ]
        }
    ]);
}
