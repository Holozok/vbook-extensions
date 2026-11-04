load("config.js");

// Mỗi trang của tài liệu được khai báo bằng một lời gọi docManager.addPage({...})
// nhúng trong HTML: contentUrl trỏ tới nội dung trang, các trang đầu nằm sẵn
// trong chính trang tài liệu (innerPageElem) nên không có contentUrl.
function readPages(html, fallbackUrl) {
    var chapters = [];
    var seen = {};
    var pattern = /docManager\.addPage\(\{([\s\S]*?)\}\);/g;
    var match;

    while ((match = pattern.exec(html)) !== null) {
        var block = match[1];
        var number = /pageNum:\s*(\d+)/.exec(block);
        if (!number) continue;

        var page = number[1];
        if (seen[page]) continue;
        seen[page] = true;

        var content = /contentUrl:\s*"([^"]+)"/.exec(block);
        chapters.push({
            number: parseInt(page, 10),
            name: "Trang " + page,
            url: content ? content[1] : fallbackUrl + "#page" + page
        });
    }

    chapters.sort(function (a, b) {
        return a.number - b.number;
    });

    var list = [];
    for (var i = 0; i < chapters.length; i++) {
        list.push({ name: chapters[i].name, url: chapters[i].url });
    }
    return list;
}

function execute(url) {
    url = normalizeUrl(url);

    // Trang nhúng chỉ là cùng một tài liệu; trang tài liệu chuẩn liệt kê đủ mọi
    // trang với contentUrl riêng nên đọc từ đó trước.
    var id = documentId(url);
    if (id && url.indexOf("/embeds/") > -1) url = BASE_URL + "/document/" + id;

    var res = fetch(url);
    if (!res.ok) return Response.error("HTTP " + res.status);
    var chapters = readPages(res.text() + "", url);

    if (chapters.length === 0) {
        var embed = embedUrl(url);
        if (!embed) return Response.error("Không tìm thấy nội dung tài liệu");
        var embedRes = fetch(embed);
        if (!embedRes.ok) return Response.error("HTTP " + embedRes.status);
        chapters = readPages(embedRes.text() + "", embed);
    }

    if (chapters.length === 0) return Response.error("Không tìm thấy nội dung tài liệu");
    return Response.success(chapters);
}
