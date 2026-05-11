var http = require("http");
var fs = require("fs");
var path = require("path");
var dir = __dirname;

var NAMES = {
  weibo: "\u5fae\u535a\u70ed\u641c",
  zhihu: "\u77e5\u4e4e\u70ed\u699c",
  baidu: "\u767e\u5ea6\u70ed\u641c",
  bilibili: "B\u7ad9\u70ed\u95e8",
  toutiao: "\u4eca\u65e5\u5934\u6761",
  douyin: "\u62b6\u97f3\u70ed\u641c",
  tieba: "\u767e\u5ea6\u8d34\u5427"
};

var platforms = require("./platforms");
var allPlatforms = platforms.allPlatforms;
var bilibiliGetQRCode = platforms.bilibiliGetQRCode;
var bilibiliPollQR = platforms.bilibiliPollQR;
var weiboGetQR = platforms.weiboGetQR, weiboPollQR = platforms.weiboPollQR;
var zhihuGetQR = platforms.zhihuGetQR, zhihuPollQR = platforms.zhihuPollQR;
var baiduGetQR = platforms.baiduGetQR, baiduPollQR = platforms.baiduPollQR;
var douyinGetQR = platforms.douyinGetQR, douyinPollQR = platforms.douyinPollQR;
var toutiaoGetQR = platforms.toutiaoGetQR, toutiaoPollQR = platforms.toutiaoPollQR;
var tiebaGetQR = platforms.tiebaGetQR, tiebaPollQR = platforms.tiebaPollQR;
var getCookies = platforms.getCookies;
var saveCookies = platforms.saveCookies;

function readBody(req) {
  return new Promise(function(resolve, reject) {
    var b = "";
    req.on("data", function(c) { b += c; });
    req.on("end", function() { resolve(b); });
    req.on("error", reject);
  });
}
var currentData = null;
var refreshing = false;

async function fetchAll() {
  if (refreshing) return currentData;
  refreshing = true;
  console.log("[" + new Date().toLocaleTimeString() + "] \u5f00\u59cb\u6293\u53d6\u6570\u636e...");
  try {
    var results = await Promise.all(allPlatforms.map(function(p) { return p.fn(); }));
    currentData = {
      timestamp: new Date().toISOString(),
      platforms: results.map(function(r) {
        return {
          name: NAMES[r.platform] || r.platform,
          count: r.items ? r.items.length : 0,
          error: r.error || null,
          items: r.items || []
        };
      })
    };
    var total = currentData.platforms.reduce(function(s, p) { return s + (p.items ? p.items.length : 0); }, 0);
    console.log("[" + new Date().toLocaleTimeString() + "] \u6293\u53d6\u5b8c\u6210\uff0c\u5171 " + total + " \u6761");
    var fname = "trending_" + new Date().toISOString().replace(/[:.]/g, "-") + ".json";
    fs.writeFileSync(path.join(dir, fname), JSON.stringify(currentData, null, 2), "utf8");
    cleanOldSnapshots(5);
  } catch(e) {
    console.error("\u6293\u53d6\u5931\u8d25:", e.message);
  }
  refreshing = false;
  return currentData;
}

function cleanOldSnapshots(keep) {
  try {
    var files = fs.readdirSync(dir)
      .filter(function(f) { return f.indexOf("trending_") === 0 && f.endsWith(".json"); })
      .sort();
    if (files.length > keep) {
      var toDelete = files.slice(0, files.length - keep);
      toDelete.forEach(function(f) {
        fs.unlinkSync(path.join(dir, f));
        console.log("\u2702 \u5df2\u6e05\u7406\u65e7\u5feb\u7167: " + f);
      });
    }
  } catch(e) { /* ignore */ }
}

function buildHTML(data) {
  var css = fs.readFileSync(path.join(dir, "style.css"), "utf8");
  var js = fs.readFileSync(path.join(dir, "app.js"), "utf8");
  var dataStr = JSON.stringify(data);
  var Q = String.fromCharCode(34);
  var L = "<";
  var G = ">";
  var out = [];
  out.push("<!DOCTYPE html>");
  out.push(L + "html lang=" + Q + "zh-CN" + Q + G);
  out.push(L + "head" + G);
  out.push(L + "meta charset=" + Q + "UTF-8" + Q + G);
  out.push(L + "meta name=" + Q + "viewport" + Q + " content=" + Q + "width=device-width,initial-scale=1.0" + Q + G);
  out.push(L + "title" + G + "\u70ed\u699c\u6c47\u603b" + L + "/title" + G);
  out.push(L + "style" + G);
  out.push(css);
  out.push(L + "/style" + G);
  out.push(L + "/head" + G);
  out.push(L + "body class=" + Q + "dark" + Q + G);
  out.push(L + "div class=" + Q + "hdr" + Q + G);
  out.push("  " + L + "h1" + G + "\ud83c\udf10 \u591a\u5e73\u53f0\u70ed\u699c\u6c47\u603b" + L + "/h1" + G);
  out.push("  " + L + "div class=" + Q + "sub" + Q + " id=" + Q + "ts" + Q + G + L + "/div" + G);
  out.push(L + "/div" + G);
  out.push(L + "div class=" + Q + "ctrl" + Q + G);
  out.push("  " + L + "input id=" + Q + "numIn" + Q + " type=" + Q + "number" + Q + " min=" + Q + "1" + Q + " placeholder=" + Q + "\u8f93\u5165\u5e8f\u53f7\u67e5\u770b\u8be6\u60c5" + Q + G);
  out.push("  " + L + "button onclick=" + Q + "goDetail()" + Q + G + "\u67e5\u770b\u8be6\u60c5" + L + "/button" + G);
  out.push("  " + L + "button id=" + Q + "refreshBtn" + Q + " onclick=" + Q + "manualRefresh()" + Q + G + "\ud83d\udd04 \u5237\u65b0" + L + "/button" + G);
  out.push("  " + L + "select id=" + Q + "intervalSel" + Q + " onchange=" + Q + "setAutoInterval(this.value)" + Q + G);
  out.push("    " + L + "option value=" + Q + "0" + Q + G + "\u81ea\u52a8\u5237\u65b0\u5173\u95ed" + L + "/option" + G);
  out.push("    " + L + "option value=" + Q + "300000" + Q + " selected" + G + "5\u5206\u949f" + L + "/option" + G);
  out.push("    " + L + "option value=" + Q + "900000" + Q + G + "15\u5206\u949f" + L + "/option" + G);
  out.push("    " + L + "option value=" + Q + "1800000" + Q + G + "30\u5206\u949f" + L + "/option" + G);
  out.push("    " + L + "option value=" + Q + "3600000" + Q + G + "1\u5c0f\u65f6" + L + "/option" + G);
  out.push("  " + L + "/select" + G);
  out.push("  " + L + "span id=" + Q + "nextRefresh" + Q + " class=" + Q + "nxt" + Q + G + L + "/span" + G);
  out.push("  " + L + "div class=" + Q + "thm" + Q + G);
  out.push("    " + L + "div class=" + Q + "dot d1" + Q + " onclick=" + Q + "setTheme('dark')" + Q + " title=" + Q + "\u6df1\u8272" + Q + G + L + "/div" + G);
  out.push("    " + L + "div class=" + Q + "dot d2" + Q + " onclick=" + Q + "setTheme('light')" + Q + " title=" + Q + "\u6d45\u8272" + Q + G + L + "/div" + G);
  out.push("    " + L + "div class=" + Q + "dot d3" + Q + " onclick=" + Q + "setTheme('fresh')" + Q + " title=" + Q + "\u6e05\u65b0" + Q + G + L + "/div" + G);
  out.push("    " + L + "input type=" + Q + "color" + Q + " value=" + Q + "#6c5ce7" + Q + " onchange=" + Q + "setCust(this.value)" + Q + " title=" + Q + "\u81ea\u5b9a\u4e49" + Q + G);
  out.push("  " + L + "/div" + G);
  out.push("  " + L + "label class=" + Q + "imp" + Q + G + "\ud83d\udcc2 \u5bfc\u5165" + L + "input type=" + Q + "file" + Q + " accept=" + Q + ".json" + Q + " style=" + Q + "display:none" + Q + " onchange=" + Q + "importFile(this)" + Q + G + L + "/label" + G);
  out.push("  " + L + "button class=" + Q + "ck-toggle" + Q + " id=" + Q + "ckToggle" + Q + " onclick=" + Q + "toggleCookiePanel()" + Q + G + "\ud83d\udd11 Cookie" + L + "/button" + G);
  out.push(L + "/div" + G);
  out.push(L + "div class=" + Q + "ck-panel" + Q + " id=" + Q + "ckPanel" + Q + G);
  out.push("  " + L + "div class=" + Q + "ck-hint" + Q + G + "\ud83d\udccc \u5e73\u53f0\u767b\u5f55\u4e0d\u662f\u5fc5\u9009\u7684\uff0c\u4e0d\u767b\u5f55\u4e5f\u80fd\u62a2\u6570\u636e\u3002\u767b\u5f55\u540e\u7c98\u8d34 Cookie \u53ef\u83b7\u53d6\u66f4\u591a\u6570\u636e\u3002" + L + "/div" + G);
  out.push("  " + L + "a href=" + Q + "/login" + Q + " style=" + Q + "display:block;text-align:center;color:#6c5ce7;margin:8px 0;font-size:13px" + Q + G + "\ud83d\udd10 \u767b\u5f55\u83b7\u53d6 Cookie (\u63a8\u8350)" + L + "/a" + G);
  out.push("  " + L + "div class=" + Q + "ck-grid" + Q + " id=" + Q + "ckGrid" + Q + G + L + "/div" + G);
  out.push(L + "/div" + G);
  out.push(L + "div class=" + Q + "tabs" + Q + " id=" + Q + "tabs" + Q + G + L + "/div" + G);
  out.push(L + "div class=" + Q + "cnt" + Q + " id=" + Q + "count" + Q + G + L + "/div" + G);
  out.push(L + "div class=" + Q + "ct" + Q + " id=" + Q + "list" + Q + G + L + "/div" + G);
  out.push(L + "div class=" + Q + "pager" + Q + " id=" + Q + "pager" + Q + G + L + "/div" + G);
  out.push(L + "div class=" + Q + "ov" + Q + " id=" + Q + "overlay" + Q + " onclick=" + Q + "if(event.target===this)closeModal()" + Q + G + L + "div class=" + Q + "md" + Q + " id=" + Q + "modal" + Q + G + L + "/div" + G + L + "/div" + G);
  out.push(L + "script" + G);
  out.push("var DATA = " + dataStr + ";");
  out.push("var SERVER_MODE=true;");
  out.push(js);
  out.push(L + "/script" + G);
  out.push(L + "div id=" + Q + "ckToast" + Q + " class=" + Q + "ck-toast" + Q + G + L + "/div" + G);
  out.push(L + "/body" + G);
  out.push(L + "/html" + G);
  return out.join("\n");
}

function buildCapturePage() {
  var platforms = [
    { key: "weibo", name: "΢��", url: "https://weibo.com", icon: "\ud83d\udce8" },
    { key: "zhihu", name: "֪��", url: "https://www.zhihu.com", icon: "\ud83d\udca1" },
    { key: "baidu", name: "�ٶ�", url: "https://www.baidu.com", icon: "\ud83d\udd0d" },
    { key: "bilibili", name: "Bվ", url: "https://www.bilibili.com", icon: "\ud83c\udfac" },
    { key: "toutiao", name: "����ͷ��", url: "https://www.toutiao.com", icon: "\ud83d\udcf0" },
    { key: "douyin", name: "����", url: "https://www.douyin.com", icon: "\ud83c\udfa4" },
    { key: "tieba", name: "�ٶ�����", url: "https://tieba.baidu.com", icon: "\ud83d\udcac" }
  ];
  var html = [];
  html.push('<!DOCTYPE html>');
  html.push('<html lang="zh-CN">');
  html.push('<head>');
  html.push('<meta charset="UTF-8">');
  html.push('<meta name="viewport" content="width=device-width,initial-scale=1.0">');
  html.push('<title>Cookie \u4e00\u952e\u6355\u83b7</title>');
  html.push('<style>');
  html.push('*{box-sizing:border-box;margin:0;padding:0}');
  html.push('body{font-family:system-ui,-apple-system,sans-serif;background:#0f0f0f;color:#e0e0e0;min-height:100vh;padding:20px}');
  html.push('.container{max-width:900px;margin:0 auto}');
  html.push('h1{text-align:center;margin-bottom:8px;font-size:28px}');
  html.push('.sub{text-align:center;color:#888;margin-bottom:24px;font-size:14px}');
  html.push('.sub a{color:#6c5ce7;text-decoration:none}');
  html.push('.tip{background:#16213e;border:1px solid #1a3a5c;border-radius:8px;padding:14px;font-size:13px;line-height:1.8;margin-bottom:24px}');
  html.push('.tip b{color:#6c5ce7}');
  html.push('.steps{background:#1a1a2e;border:1px solid #333;border-radius:12px;padding:20px;margin-bottom:24px}');
  html.push('.steps h3{margin-bottom:10px;font-size:15px}');
  html.push('.steps ol{padding-left:24px;line-height:2}');
  html.push('.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}');
  html.push('.card{background:#1a1a2e;border:1px solid #333;border-radius:12px;padding:20px;display:flex;flex-direction:column;align-items:center;gap:12px}');
  html.push('.card .icon{font-size:32px}');
  html.push('.card .name{font-size:16px;font-weight:600}');
  html.push('.card .url{font-size:12px;color:#666}');
  html.push('.bm-btn{display:inline-block;padding:10px 20px;background:#6c5ce7;color:#fff;border-radius:8px;font-size:14px;font-weight:600;text-decoration:none;cursor:grab;user-select:none;transition:all .2s}');
  html.push('.bm-btn:hover{background:#5a4bd6;transform:translateY(-1px)}');
  html.push('.bm-btn:active{cursor:grabbing}');
  html.push('.open-btn{padding:8px 16px;background:#333;color:#e0e0e0;border-radius:8px;font-size:13px;text-decoration:none;border:1px solid #444;transition:all .2s}');
  html.push('.open-btn:hover{background:#444}');
  html.push('.status{font-size:12px;color:#27ae60;min-height:18px}');
  html.push('</style>');
  html.push('</head>');
  html.push('<body>');
  html.push('<div class="container">');
  html.push('<h1>\ud83d\udd11 Cookie \u4e00\u952e\u6355\u83b7</h1>');
  html.push('<p class="sub"><a href="/">\u2190 \u8fd4\u56de\u70ed\u699c</a> \u00a0|\u00a0 <a href="/cookies">\ud83d\udcdd \u624b\u52a8\u7f16\u8f91</a></p>');
  html.push('<div class="steps">');
  html.push('<h3>\ud83d\udccc \u4f7f\u7528\u65b9\u6cd5</h3>');
  html.push('<ol>');
  html.push('<li><b>\u62d6\x62fd</b> \u4e0b\u65b9\u5e73\u53f0\u5361\u7247\u4e0a\u7684<font color="#6c5ce7">\u300c\u6355\u83b7 Cookie\u300d</font>\u6309\u94ae\u5230\u6d4f\u89c8\u5668\u4e66\u7b7e\u680f</li>');
  html.push('<li>\u6253\u5f00\u5bf9\u5e94\u5e73\u53f0\u7f51\u7ad9\u5e76<font color="#6c5ce7">\u767b\u5f55</font>\u4f60\u7684\u8d26\u53f7</li>');
  html.push('<li>\u767b\u5f55\u540e\u70b9\u51fb\u4e66\u7b7e\u680f\u7684<font color="#6c5ce7">\u300c\u6355\u83b7 Cookie\u300d</font>\u6309\u94ae</li>');
  html.push('<li>\u663e\u793a<font color="#27ae60">\u2713 \u6355\u83b7\u6210\u529f</font>\u5c31\u5927\u529f\u544a\u6210\u4e86\uff01</li>');
  html.push('</ol>');
  html.push('</div>');
  html.push('<div class="grid">');
  platforms.forEach(function(p) {
    var bmCode = "javascript:void(function(){var x=new XMLHttpRequest();x.open('POST','http://localhost:3000/api/cookie/" + p.key + "',true);x.setRequestHeader('Content-Type','text/plain');x.send(document.cookie);alert('\u2705 " + p.name + " Cookie \u5df2\u6355\u83b7\uff01')})()";
    html.push('<div class="card">');
    html.push('<div class="icon">' + p.icon + '</div>');
    html.push('<div class="name">' + p.name + '</div>');
    html.push('<div class="url">' + p.url + '</div>');
    html.push('<a class="bm-btn" href="' + bmCode + '" onclick="event.preventDefault();alert(\u2018\u8bf7\u5c06\u6b64\u6309\u94ae\u62d6\x62fd\u5230\u6d4f\u89c8\u5668\u4e66\u7b7e\u680f\u540e\u4f7f\u7528\u2019)">' + p.icon + ' \u6355\u83b7 Cookie</a>');
    html.push('<a class="open-btn" href="' + p.url + '" target="_blank">\u6253\u5f00 ' + p.name + ' \u2192</a>');
    html.push('<div class="status" id="st_' + p.key + '"></div>');
    html.push('</div>');
  });
  html.push('</div>');
  html.push('</div>');
  html.push('<script>');
  html.push('function checkCookies(){fetch("/api/cookies").then(function(r){return r.json()}).then(function(d){');
  platforms.forEach(function(p) {
    html.push('  var s_' + p.key + '=document.getElementById("st_' + p.key + '");if(d.' + p.key + '&&d.' + p.key + '.cookie){s_' + p.key + '.textContent="\u2705 \u5df2\u6355\u83b7"}else{s_' + p.key + '.textContent="\u274c \u672a\u6355\u83b7"}');
  });
  html.push('})}checkCookies();setInterval(checkCookies,3000);');
  html.push('</script>');
  html.push('</body>');
  html.push('</html>');
  return html.join("\n");
}

var PORT = 3000;
var refreshInterval = null;

function startAutoRefresh(ms) {
  if (refreshInterval) clearInterval(refreshInterval);
  if (ms > 0) {
    refreshInterval = setInterval(function() { fetchAll(); }, ms);
    console.log("\u81ea\u52a8\u5237\u65b0\u5df2\u8bbe\u7f6e: " + (ms/60000) + " \u5206\u949f");
  } else {
    console.log("\u81ea\u52a8\u5237\u65b0\u5df2\u5173\u95ed");
  }
}

var server = http.createServer(function(req, res) {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400"
    });
    res.end();
    return;
  }
  if (req.url === "/" || req.url === "/index.html") {
    if (!currentData) {
      fetchAll().then(function(data) {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(buildHTML(data));
      });
    } else {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(buildHTML(currentData));
    }
  } else if (req.url === "/api/data") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" });
    res.end(JSON.stringify(currentData || { timestamp: "", platforms: [] }));
  } else if (req.url === "/api/refresh") {
    fetchAll().then(function(data) {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, count: data.platforms.reduce(function(s,p){return s+(p.items?p.items.length:0)},0) }));
    });
  } else if (req.url.startsWith("/api/interval/")) {
    var ms = parseInt(req.url.split("/")[3]) || 0;
    startAutoRefresh(ms);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, interval: ms }));
  } else if (req.url === "/cookies") {
    var pg = fs.readFileSync(path.join(dir, "cookie-editor.html"), "utf8");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(pg);
  } else if (req.url === "/api/cookies" && req.method === "GET") {
    var ck = fs.readFileSync(path.join(dir, "cookies.json"), "utf8");
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(ck);
  } else if (req.url === "/api/cookies" && req.method === "POST") {
    readBody(req).then(function(body) {
      try {
        var parsed = JSON.parse(body);
        fs.writeFileSync(path.join(dir, "cookies.json"), JSON.stringify(parsed, null, 2), "utf8");
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      } catch(e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: e.message }));
      }
    });
  } else if (req.url.match(/^\/api\/cookie\/[a-z]+$/) && req.method === "POST") {
    var platform = req.url.split("/")[3];
    readBody(req).then(function(body) {
      try {
        var data = {};
        try { data = JSON.parse(fs.readFileSync(path.join(dir, "cookies.json"), "utf8")); } catch(e) {}
        data[platform] = { cookie: body.trim() };
        fs.writeFileSync(path.join(dir, "cookies.json"), JSON.stringify(data, null, 2), "utf8");
        res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
        res.end(JSON.stringify({ ok: true }));
      } catch(e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: e.message }));
      }
    });
  } else if (req.url === "/api/qr/bilibili" && req.method === "GET") {
    bilibiliGetQRCode().then(function(r) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(r));
    });
  } else if (req.url.startsWith("/api/qr/bilibili/poll") && req.method === "GET") {
    var key = (req.url.split("key=")[1] || "").split("&")[0];
    if (!key) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "missing qrcode_key" }));
    } else {
      bilibiliPollQR(key).then(function(r) {
        console.log("[QR Poll] bilibili result:", JSON.stringify(r));
        // If login success (code=0), extract Set-Cookie from the poll response URL
        // We need to fetch the redirect URL to get the actual cookie
        if (r.code === 0 && r.url) {
          var https = require("https");
          var u = new (require("url").URL)(r.url);
          https.get({
            hostname: u.hostname,
            path: u.pathname + u.search,
            headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
            timeout: 10000
          }, function(resp) {
            var cookies = resp.headers["set-cookie"] || [];
            var cookieStr = cookies.map(function(c) { return c.split(";")[0]; }).join("; ");
            if (cookieStr) saveCookies("bilibili", cookieStr);
            res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
            res.end(JSON.stringify({ code: r.code, message: r.message, cookie: cookieStr }));
          }).on("error", function() {
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify(r));
          });
        } else {
          res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
          res.end(JSON.stringify(r));
        }
      }).catch(function(e) {
        console.error("[QR Poll Error] bilibili:", e.message);
        res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
        res.end(JSON.stringify({ code: -1, message: e.message }));
      });
    }
  } else if (req.url && req.url.match(/^\/api\/qr\/(weibo|zhihu|baidu|douyin|toutiao|tieba)$/)) {
    var plat = req.url.match(/^\/api\/qr\/(\w+)$/)[1];
    var getMap = { weibo: weiboGetQR, zhihu: zhihuGetQR, baidu: baiduGetQR, douyin: douyinGetQR, toutiao: toutiaoGetQR, tieba: tiebaGetQR };
    if (getMap[plat]) getMap[plat]().then(function(d) {
      res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
      res.end(JSON.stringify(d));
    });
  } else if (req.url && req.url.match(/^\/api\/qr\/(weibo|zhihu|baidu|douyin|toutiao|tieba)\/poll/)) {
    var m = req.url.match(/^\/api\/qr\/(\w+)\/poll/);
    var plat = m[1];
    var uo = new (require("url").URL)(req.url, "http://localhost");
    var qk = uo.searchParams.get("key") || "";
    var pollMap = { weibo: weiboPollQR, zhihu: zhihuPollQR, baidu: baiduPollQR, douyin: douyinPollQR, toutiao: toutiaoPollQR, tieba: tiebaPollQR };
    if (pollMap[plat]) pollMap[plat](qk).then(function(d) {
      console.log("[QR Poll] " + plat + " result:", JSON.stringify(d));
      if (d.code === 0 && d.cookie) saveCookies(plat, d.cookie);
      res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
      res.end(JSON.stringify(d));
    }).catch(function(e) {
      console.error("[QR Poll Error] " + plat + ":", e.message);
      res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
      res.end(JSON.stringify({ code: -1, message: e.message }));
    });
  } else if (req.url === "/api/login/cookie" && req.method === "POST") {
    readBody(req).then(function(body) {
      try {
        var parsed = JSON.parse(body);
        if (!parsed.platform || !parsed.cookie) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "missing platform or cookie" }));
          return;
        }
        saveCookies(parsed.platform, parsed.cookie.trim());
        res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
        res.end(JSON.stringify({ ok: true }));
      } catch(e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: e.message }));
      }
    });
  } else if (req.url === "/login") {
    var pg = fs.readFileSync(path.join(dir, "login.html"), "utf8");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(pg);
  } else if (req.url === "/capture") {
    var pg = buildCapturePage();
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(pg);
  } else if (req.url === "/api/auto-capture" && req.method === "POST") {
    readBody(req).then(function(body) {
      try {
        var parsed = JSON.parse(body);
        if (!parsed.platform || !parsed.cookie) {
          res.writeHead(400, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
          res.end(JSON.stringify({ ok: false, error: "missing platform or cookie" }));
          return;
        }
        saveCookies(parsed.platform, parsed.cookie.trim());
        res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
        res.end(JSON.stringify({ ok: true, platform: parsed.platform }));
      } catch(e) {
        res.writeHead(400, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
        res.end(JSON.stringify({ ok: false, error: e.message }));
      }
    });
  } else if (req.url === "/api/auto-capture-all" && req.method === "POST") {
    readBody(req).then(function(body) {
      try {
        var parsed = JSON.parse(body);
        if (!parsed.cookies || typeof parsed.cookies !== "object") {
          res.writeHead(400, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
          res.end(JSON.stringify({ ok: false, error: "missing cookies" }));
          return;
        }
        var data = {};
        try { data = JSON.parse(fs.readFileSync(path.join(dir, "cookies.json"), "utf8")); } catch(e) {}
        var saved = [];
        Object.keys(parsed.cookies).forEach(function(k) {
          if (parsed.cookies[k]) {
            data[k] = { cookie: parsed.cookies[k].trim() };
            saved.push(k);
          }
        });
        fs.writeFileSync(path.join(dir, "cookies.json"), JSON.stringify(data, null, 2), "utf8");
        res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
        res.end(JSON.stringify({ ok: true, saved: saved }));
      } catch(e) {
        res.writeHead(400, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
        res.end(JSON.stringify({ ok: false, error: e.message }));
      }
    });
  } else {
    res.writeHead(404);
    res.end("Not Found");
  }
});

fetchAll().then(function() {
  startAutoRefresh(300000);
  server.listen(PORT, function() {
    console.log("\n\u2705 \u670d\u52a1\u5df2\u542f\u52a8: http://localhost:" + PORT);
    console.log("   \u81ea\u52a8\u5237\u65b0: \u6bcf 5 \u5206\u949f");
    console.log("   \u6309 Ctrl+C \u505c\u6b62\n");
  });
});
