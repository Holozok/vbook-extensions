load("config.js");

// Người dùng có thể dán thẳng link Scribd hoặc chỉ ID tài liệu vào ô tìm kiếm.
function findById(id) {
    var url = BASE_URL + "/document/" + id;
    var res = fetch(url);
    if (!res.ok) return null;

    var info = documentInfo(res.html());
    if (!info.name) return null;

    return {
        name: info.name,
        link: url,
        cover: info.cover,
        description: info.pages,
        host: BASE_URL
    };
}

function execute(key, page) {
    var text = (key + "").trim();
    var id = documentId(text);
    // ID Scribd là dãy số dài (thường 9 chữ số); số ngắn như "2024" vẫn là từ khoá.
    if (!id && /^\d{6,}$/.test(text)) id = text;

    if (id) {
        var item = findById(id);
        if (item) return Response.success([item], "");
        return Response.error("Không tìm thấy tài liệu có ID " + id + " (link sai hoặc tài liệu đã bị xoá)");
    }

    var current = parseInt(page || "1", 10) || 1;

    var result = searchDocuments(key, current);
    if (!result.ok) return Response.error("HTTP " + result.status);

    var items = [];
    var seen = {};

    for (var i = 0; i < result.documents.length; i++) {
        var doc = result.documents[i];
        var link = doc.reader_url + "";
        if (!link || link.indexOf("/document/") === -1 || seen[link]) continue;
        seen[link] = true;

        items.push({
            name: (doc.title || "") + "",
            link: link,
            cover: (doc.image_url || doc.retina_image_url || "") + "",
            description: (doc.description || "") + "",
            host: BASE_URL
        });
    }

    var next = current < result.pages ? String(current + 1) : "";
    return Response.success(items, next);
}
