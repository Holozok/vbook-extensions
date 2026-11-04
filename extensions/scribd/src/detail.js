load("config.js");

function execute(url) {
    url = normalizeUrl(url);

    // Link /embeds/{id}/content chỉ là trang nhúng của cùng tài liệu, không có
    // tiêu đề/tác giả nên quy về trang tài liệu chuẩn trước khi đọc thông tin.
    var id = documentId(url);
    if (id && url.indexOf("/embeds/") > -1) url = BASE_URL + "/document/" + id;

    var res = fetch(url);
    if (!res.ok) return Response.error("HTTP " + res.status);
    var info = documentInfo(res.html());
    if (!info.name) return Response.error("Không tìm thấy tài liệu");

    var extra = [];
    if (info.pages) extra.push(info.pages);
    if (info.views) extra.push(info.views);

    return Response.success({
        name: info.name,
        cover: info.cover,
        host: BASE_URL,
        author: info.author,
        description: "",
        detail: extra.join(" • "),
        ongoing: false,
        url: url
    });
}
