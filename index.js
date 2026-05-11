#!/usr/bin/env node

const { allPlatforms } = require("./platforms");
const fs = require("fs");

const NAMES = {
  weibo: "\u5fae\u535a\u70ed\u641c",
  zhihu: "\u77e5\u4e4e\u70ed\u699c",
  baidu: "\u767e\u5ea6\u70ed\u641c",
  bilibili: "B\u7ad9\u70ed\u95e8",
  toutiao: "\u4eca\u65e5\u5934\u6761",
  douyin: "\u62b6\u97f3\u70ed\u641c",
  tieba: "\u767e\u5ea6\u8d34\u5427",
};

function bar(char, len) {
  console.log(char.repeat(len));
}

function show(result) {
  var name = NAMES[result.platform] || result.platform;
  console.log("");
  bar("=", 56);
  console.log("  " + name);
  bar("=", 56);

  if (result.error) {
    console.log("  [\u9519\u8bef] " + result.error);
    return;
  }
  if (!result.items || result.items.length === 0) {
    console.log("  \u65e0\u6570\u636e");
    return;
  }

  var top = result.items.slice(0, 15);
  top.forEach(function (item) {
    var num = String(item.rank).padStart(2, " ");
    var hot = item.hot ? " (" + item.hot + ")" : "";
    console.log("  " + num + ". " + item.title + hot);
  });
  if (result.items.length > 15) {
    console.log("  ... \u53ca\u5176\u4ed6 " + (result.items.length - 15) + " \u6761");
  }
}

function saveJSON(results) {
  var out = {
    timestamp: new Date().toISOString(),
    platforms: results.map(function (r) {
      return {
        name: NAMES[r.platform] || r.platform,
        count: r.items ? r.items.length : 0,
        error: r.error || null,
        items: r.items || [],
      };
    }),
  };
  var fname =
    "trending_" + new Date().toISOString().replace(/[:.]/g, "-") + ".json";
  fs.writeFileSync(fname, JSON.stringify(out, null, 2), "utf8");
  console.log("");
  console.log("\u5df2\u4fdd\u5b58\u5230: " + fname);
}

async function main() {
  console.log("");
  console.log("\u{1f30d} \u591a\u5e73\u53f0\u70ed\u641c\u699c\u6c47\u603b");
  console.log("\u6b63\u5728\u6293\u53d6 " + allPlatforms.length + " \u4e2a\u5e73\u53f0...");

  var results = await Promise.all(
    allPlatforms.map(function (p) {
      var name = NAMES[p.name] || p.name;
      console.log("  > " + name + "...");
      return p.fn();
    })
  );

  results.forEach(show);

  console.log("");
  bar("=", 56);
  console.log("  \u6c47\u603b");
  bar("=", 56);
  var total = 0;
  var ok = 0;
  results.forEach(function (r) {
    var name = NAMES[r.platform] || r.platform;
    if (r.error) {
      console.log("  " + name + ": \u5931\u8d25 - " + r.error);
    } else {
      var count = r.items ? r.items.length : 0;
      total += count;
      ok++;
      console.log("  " + name + ": " + count + " \u6761");
    }
  });
  console.log("");
  console.log(
    "\u5171\u8ba1: " + total + " \u6761 (" + ok + "/" + allPlatforms.length + " \u5e73\u53f0\u6210\u529f)"
  );

  saveJSON(results);
  console.log("");
}

main().catch(function (e) {
  console.error("\u81f4\u547d\u9519\u8bef:", e.message);
  process.exit(1);
});
