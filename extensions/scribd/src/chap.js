load("config.js");

function styleNumber(style, key) {
    var match = new RegExp(key + "\\s*:\\s*(-?\\d+)").exec(style || "");
    return match ? parseInt(match[1], 10) : null;
}

function isGroup(element) {
    return /(^|\s)g(\s|$)/.test(element.attr("class") + "");
}

// Text layer của Scribd đặt từng đoạn chữ trong span định vị tuyệt đối; các span
// lồng nhau chỉ dùng để căn chữ nên chỉ cần lấy toàn bộ text bên trong rồi ghép
// lại, giữ nguyên khoảng trắng gốc của tài liệu.
function spanText(element) {
    var html = (element.html() + "")
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, "&");
    return html.replace(/[\u00a0\t\r\n]+/g, " ");
}

function extractText(html) {
    var doc = Html.parse("<div>" + html + "</div>");
    var blocks = [];

    doc.select("div.text_layer").forEach(function (layer) {
        var items = [];
        var top = 0;

        layer.select("span.g, span.a").forEach(function (element) {
            var style = element.attr("style");
            var ownTop = styleNumber(style, "top");

            if (isGroup(element)) {
                if (ownTop !== null) top = ownTop;
                return;
            }
            if (ownTop !== null) top = ownTop;

            var text = spanText(element);
            if (!text.replace(/\s+/g, "")) return;
            items.push({ top: top, left: styleNumber(style, "left") || 0, text: text });
        });

        if (items.length === 0) return;
        items.sort(function (a, b) {
            return a.top - b.top || a.left - b.left;
        });

        var rows = [];
        for (var i = 0; i < items.length; i++) {
            var last = rows[rows.length - 1];
            if (last && Math.abs(items[i].top - last.top) <= 50) last.items.push(items[i]);
            else rows.push({ top: items[i].top, items: [items[i]] });
        }

        // Trong một dòng, thứ tự đọc là trái sang phải; chỉ số trên/dưới (ví dụ
        // chữ "rd" của "3rd") lệch top vài đơn vị nên phải sắp lại theo left.
        for (var r = 0; r < rows.length; r++) {
            rows[r].items.sort(function (a, b) {
                return a.left - b.left;
            });
            var rowText = "";
            for (var p = 0; p < rows[r].items.length; p++) rowText += rows[r].items[p].text;
            rows[r].text = rowText.replace(/ {2,}/g, " ").trim();
        }

        var gaps = [];
        for (var j = 1; j < rows.length; j++) gaps.push(rows[j].top - rows[j - 1].top);
        gaps.sort(function (a, b) {
            return a - b;
        });
        var spacing = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0;

        var lines = [];
        for (var k = 0; k < rows.length; k++) {
            var line = rows[k].text;
            if (!line) continue;
            if (lines.length > 0 && spacing > 0 && rows[k].top - rows[k - 1].top > spacing * 1.6) {
                lines.push("");
            }
            lines.push(line);
        }
        blocks.push(lines.join("\n"));
    });

    return blocks.join("\n\n");
}

function escapeHtml(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function jsonpPage(text) {
    var start = text.indexOf("[");
    var end = text.lastIndexOf("]");
    if (start < 0 || end <= start) return "";
    var pages = JSON.parse(text.substring(start, end + 1));
    return (pages && pages[0]) || "";
}

function execute(url) {
    url = url + "";
    var html = "";
    var page = "";

    if (url.indexOf("scribdassets.com") > -1) {
        var res = fetch(url);
        if (!res.ok) return Response.error("HTTP " + res.status);
        html = jsonpPage(res.text() + "");
    } else {
        var index = url.indexOf("#page");
        if (index < 0) return Response.error("Liên kết trang không hợp lệ");
        page = url.substring(index + 5);
        var base = url.substring(0, index);
        var pageRes = fetch(base);
        if (!pageRes.ok) return Response.error("HTTP " + pageRes.status);
        html = pageRes.html().select("#page" + page).first().html() + "";
    }

    if (!html) return Response.error("Không tải được trang " + (page || url));

    var number = /id="page(\d+)"/.exec(html);
    var title = "Trang " + (number ? number[1] : page);

    var text = extractText(html);
    if (!text) {
        // Trang scan không có lớp chữ: trả về ảnh của trang để vẫn đọc được.
        var image = /orig="([^"]+)"/.exec(html);
        if (image) return Response.success('<p><img src="' + image[1].replace(/^http:/, "https:") + '"/></p>', title);
        return Response.success("<p><i>Trang trống</i></p>", title);
    }

    var content = "<p>" + escapeHtml(text).replace(/\n\n/g, "</p><p>").replace(/\n/g, "<br/>") + "</p>";
    return Response.success(content, title);
}
