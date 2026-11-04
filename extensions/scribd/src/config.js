let BASE_URL = "https://www.scribd.com";
try {
    if (DOMAIN) {
        BASE_URL = DOMAIN;
    }
} catch (error) {
}

function normalizeUrl(url) {
    return (url + "").replace(/^(?:https?:\/\/)?(?:[^@\n\/]+@)?(?:www\.)?[^:\/\n?#]+/i, BASE_URL);
}

function documentId(url) {
    var match = /\/(?:document|embeds)\/(\d+)/.exec(url + "");
    return match ? match[1] : "";
}

function embedUrl(url) {
    var id = documentId(url);
    return id ? BASE_URL + "/embeds/" + id + "/content" : "";
}

// Thông tin cơ bản đọc từ HTML trang tài liệu (dùng cho detail và khi dán ID).
function documentInfo(doc) {
    var name = (doc.select('[data-e2e="doc_page_title"]').text() + "").trim();
    if (!name) name = (doc.select('[data-e2e="mobile-doc-page-title"]').text() + "").trim();
    if (!name) name = (doc.select('meta[property="og:title"]').attr("content") + "").trim();

    return {
        name: name,
        cover: doc.select('meta[property="og:image"]').attr("content") + "",
        author: (doc.select('[data-e2e="publish-info"] a').text() + "").trim(),
        pages: (doc.select('[data-e2e="metadata-page-count-wide"]').text() + "").trim(),
        views: (doc.select('[data-e2e="metadata-views-count-wide"]').text() + "").trim()
    };
}

// API tìm kiếm công khai của Scribd (không cần đăng nhập). Kết quả nhóm theo
// loại trong json.results, mỗi nhóm có content.documents là danh sách tài liệu.
function searchDocuments(keyword, page) {
    var res = fetch(BASE_URL + "/search/query", {
        queries: { query: keyword + "", page: String(page) },
        headers: {
            accept: "application/json",
            "x-requested-with": "XMLHttpRequest"
        }
    });
    if (!res.ok) return { ok: false, status: res.status };

    var json = res.json();
    var buckets = json.results || {};
    var documents = [];

    for (var bucket in buckets) {
        if (!buckets.hasOwnProperty(bucket)) continue;
        var group = buckets[bucket] && buckets[bucket].content && buckets[bucket].content.documents;
        if (!group) continue;
        for (var i = 0; i < group.length; i++) documents.push(group[i]);
    }

    return {
        ok: true,
        documents: documents,
        pages: parseInt(json.page_count, 10) || 0
    };
}
