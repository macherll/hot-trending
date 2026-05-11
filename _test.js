const https = require("https");
https.get("https://tophub.today/n/mproPpoq6O", {
  headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
  timeout: 10000
}, res => {
  let d = "";
  res.on("data", c => d += c);
  res.on("end", () => {
    // find item structure
    const idx = d.indexOf("Egc");
    if (idx > -1) console.log("FOUND_EGC at " + idx + ": " + d.substring(idx, idx+200));
    // look for NcItem or similar
    const idx2 = d.indexOf("itemTitle");
    if (idx2 > -1) console.log("FOUND_ITEM at " + idx2 + ": " + d.substring(idx2-50, idx2+200));
    // look for table rows
    const idx3 = d.indexOf("<tbody");
    if (idx3 > -1) console.log("FOUND_TBODY at " + idx3 + ": " + d.substring(idx3, idx3+500));
    // generic search
    const idx4 = d.indexOf("class=\"t\"");
    if (idx4 > -1) console.log("FOUND_CLASS_T at " + idx4 + ": " + d.substring(idx4-20, idx4+200));
    // find all links with zhihu
    const re = /href="([^"]*zhihu[^"]*)"[^>]*>([^<]*)<\/a>/g;
    let m, c = 0;
    while ((m = re.exec(d)) && c < 5) {
      console.log(++c + ": href=" + m[1] + " text=" + m[2].trim());
    }
    // search for common patterns
    const patterns = ["data-title", "topic-title", "hot-item", "rank-title", "content-title"];
    patterns.forEach(p => {
      const i = d.indexOf(p);
      if (i > -1) console.log("FOUND " + p + " at " + i + ": " + d.substring(i-20, i+150));
    });
  });
}).on("error", e => console.log("ERR:" + e.message));
