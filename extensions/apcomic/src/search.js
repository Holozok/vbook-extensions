load("config.js");

function execute(key, page) {
    if (!page) page = "1";
    var url = BASE_URL + "/page/" + page + "/?s=" + encodeURIComponent(key) + "&post_type=wp-manga";
    
    var res = fetch(url, {
        headers: {
            'user-agent': UserAgent.android()
        }
    });
    
    if (!res.ok) return Response.error("Search failed: " + res.status);

    var doc = res.html();
    var data = [];
    var seen = {};

    var collect = function (items, linkSelector, coverSelector) {
        items.forEach(function (item) {
            var linkEl = item.select(linkSelector).first();
            if (!linkEl) return;

            var link = (linkEl.attr("href") || "") + "";
            if (!link || seen[link]) return;
            seen[link] = true;

            if (!link.startsWith("http")) link = BASE_URL + link;

            var imgEl = item.select(coverSelector).first();
            var cover = "";
            if (imgEl) {
                cover = ((imgEl.attr("data-src") || imgEl.attr("data-lazy-src") || imgEl.attr("src") || "") + "").trim();
                if (cover.startsWith("//")) cover = "https:" + cover;
                if (cover && !cover.startsWith("http")) cover = BASE_URL + cover;
                if (cover.indexOf("dflazy") !== -1) cover = "";
            }

            data.push({
                name: (linkEl.text() || "").trim() + "",
                link: link,
                cover: cover,
                host: BASE_URL
            });
        });
    };

    var cards = doc.select(".mdr-sr-card");
    if (cards.size() > 0) {
        collect(cards, ".mdr-sr-title a", ".mdr-sr-cover img");
    } else {
        collect(doc.select(".c-tabs-item__content"), ".post-title a", ".tab-thumb img");
    }

    var hasNext = doc.select(".wp-pagenavi a.nextpostslink, .wp-pagenavi a.next, a.nextpostslink, a.next, a[rel=next]").size() > 0;

    return Response.success(data, hasNext ? String(parseInt(page) + 1) : "");
}