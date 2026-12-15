load("config.js");

function execute(url) {
    url = url.replace(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:\/\n?]+)/img, BASE_URL);
    if (url.slice(-1) === "/") url = url.slice(0, -1);
    var res = fetch(url,{
        headers: {
            'user-agent': UserAgent.android()
        }
    });
    if (!res.ok) return Response.error("Cannot load: " + res.status);

    var doc = res.html();

    var nameEl = doc.select("h1").first();
    var name = (nameEl ? nameEl.text() : "") + "";
    name = name.trim();
    if (!name) {
        name = (doc.select("meta[property=og:title]").attr("content") || "").trim();
    }

    var coverEl = doc.select("meta[property=og:image], div.summary_image img, .summary_image img").first();
    var cover = "";
    if (coverEl) {
        cover = (coverEl.attr("data-src") || coverEl.attr("src") || "") + "";
        if (!cover) cover = (coverEl.attr("content") || "") + "";
        if (cover.startsWith("//")) cover = "https:" + cover;
        if (cover && !cover.startsWith("http")) cover = BASE_URL + cover;
    }

    var author = "";
    var addAuthors = function (words) {
        words.forEach(function (word) {
            var text = (word.text() || "").trim();
            if (!text) return;
            if (author) author += ", ";
            author += text;
        });
    };
    var authorEls = doc.select(".author-content a");
    if (authorEls.size() > 0) {
        addAuthors(authorEls);
    } else {
        var details = doc.select("dl.mdr-ci-details").first();
        if (details) {
            var labels = details.select("dt");
            var values = details.select("dd");
            for (var i = 0; i < labels.size() && i < values.size(); i++) {
                var label = (labels.get(i).text() || "").toLowerCase();
                if (label.indexOf("artist") !== -1 || label.indexOf("author") !== -1) {
                    addAuthors(values.get(i).select("a"));
                }
            }
        }
    }

    var statusEl = doc.select(".post-status .summary-content, .summary .status .summary-content, .post-status, .summary .status").first();
    var status = (statusEl ? statusEl.text() : "") + "";
    var ongoing = status.indexOf("Completed") === -1 && status.indexOf("Complete") === -1 && status.indexOf("Hoàn") === -1;

//    var description = (doc.select("meta[property=og:description]").attr("content") || "").trim();
//    if (!description) {
//        var descEl = doc.select("div.summary__content, .summary .summary-content, .post-content, .entry-content, .description, .entry").first();
//        description = (descEl ? descEl.html() : "") + "";
//    }

    var genres = [];
    var seen = {};
    doc.select("a.mdr-ci-tag[href*='/porncomic-category/'], a.mdr-ci-tag[href*='/porncomic-genre/'], a[href*='/porncomic-cat/'], .genres-content a, .genres a").forEach(function (el) {
        var gTitle = (el.text() || "").trim() + "";
        var gHref = (el.attr("href") || "") + "";
        if (!gTitle || !gHref || seen[gHref]) return;
        if (!gHref.startsWith("http")) gHref = BASE_URL + gHref;
        seen[gHref] = true;
        genres.push({ title: gTitle, input: gHref, script: "gen.js" });
    });

    return Response.success({ name: name, cover: cover, host: BASE_URL, author: author, description: '', ongoing: ongoing, genres: genres });
}
