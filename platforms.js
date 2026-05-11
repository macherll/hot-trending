const fs = require('fs');
const path = require('path');
const https = require("https");
const http = require("http");
const crypto = require("crypto");


var COOKIES_FILE = path.join(__dirname, 'cookies.json');
function getCookies(platform) {
  try {
    var data = JSON.parse(fs.readFileSync(COOKIES_FILE, 'utf8'));
    return (data[platform] && data[platform].cookie) || '';
  } catch(e) { return ''; }
}

function saveCookies(platform, cookie) {
  var data = {};
  try { data = JSON.parse(fs.readFileSync(COOKIES_FILE, "utf8")); } catch(e) {}
  data[platform] = { cookie: cookie };
  fs.writeFileSync(COOKIES_FILE, JSON.stringify(data, null, 2), "utf8");
}

function defaultBilibiliCookie() {
  var id = (typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function(c) {
        var r = (Math.random() * 16) | 0;
        var v = c === "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      })
  );
  return "buvid3=" + id + "infoc; b_nut=100";
}


function fetch(url, opts) {
  opts = opts || {};
  return new Promise(function (resolve, reject) {
    var mod = url.startsWith("https") ? https : http;
    var headers = Object.assign(
      {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "application/json, text/html, */*",
      },
      opts.headers || {}
    );
    var req = mod.get(url, { headers: headers, timeout: 10000 }, function (res) {
      if (
        [301, 302, 303, 307, 308].indexOf(res.statusCode) >= 0 &&
        res.headers.location
      ) {
        return fetch(res.headers.location, opts).then(resolve).catch(reject);
      }
      var data = "";
      res.setEncoding("utf-8");
      res.on("data", function (c) {
        data += c;
      });
      res.on("end", function () {
        resolve(data);
      });
    });
    req.on("error", reject);
    req.on("timeout", function () {
      req.destroy();
      reject(new Error("timeout"));
    });
  });
}

function fetchJSON(url, opts) {
  return fetch(url, opts).then(JSON.parse);
}


function fetchHeaders(url, opts) {
  opts = opts || {};
  return new Promise(function(resolve, reject) {
    var mod = url.startsWith("https") ? https : http;
    var headers = Object.assign({
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    }, opts.headers || {});
    var req = mod.get(url, { headers: headers, timeout: 10000 }, function(res) {
      if ([301, 302, 303, 307, 308].indexOf(res.statusCode) >= 0 && res.headers.location) {
        return fetchHeaders(res.headers.location, opts).then(resolve).catch(reject);
      }
      res.resume();
      res.on("end", function() { resolve({ headers: res.headers }); });
    });
    req.on("error", reject);
    req.on("timeout", function() { req.destroy(); reject(new Error("timeout")); });
  });
}

async function weibo() {
  try {
    var data = await fetchJSON("https://weibo.com/ajax/statuses/hot_band", { headers: { Referer: "https://weibo.com", Cookie: getCookies("weibo") } });
    var list = ((data && data.data && data.data.band_list) || []);
    return {
      platform: "weibo",
      items: list.map(function (item, i) {
        return {
          rank: i + 1,
          title: item.note || item.word,
          hot: item.num ? (item.num / 10000).toFixed(1) + "\u4e07" : "",
          url:
            "https://s.weibo.com/weibo?q=" +
            encodeURIComponent(item.note || item.word),
        };
      }),
    };
  } catch (e) {
    return { platform: "weibo", error: e.message, items: [] };
  }
}

async function zhihu() {
  try {
    var data = await fetchJSON(
      "https://www.zhihu.com/api/v4/search/top_search",
      { headers: { Cookie: getCookies("zhihu") } }
    );
    if (data && data.error) {
      console.log("[zhihu] API error, trying tophub fallback");
      return await zhihuFromTophub();
    }
    var list = ((data && data.top_search && data.top_search.words) || []);
    if (!list.length) {
      console.log("[zhihu] API returned empty, trying tophub fallback");
      return await zhihuFromTophub();
    }
    return {
      platform: "zhihu",
      items: list.map(function (item, i) {
        return {
          rank: i + 1,
          title: item.query || "",
          hot: "",
          url: "https://www.zhihu.com/search?q=" + encodeURIComponent(item.query),
        };
      }),
    };
  } catch (e) {
    console.log("[zhihu] API exception: " + e.message + ", trying tophub fallback");
    return await zhihuFromTophub();
  }
}

async function zhihuFromTophub() {
  try {
    var html = await fetch("https://tophub.today/n/mproPpoq6O", {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
      }
    });
    var items = [];
    var re = new RegExp("href=\"(https:\/\/www\\.zhihu\\.com\/question\/[^\"]+)\"[^>]*target=\"_blank\"[^>]*>([^<]+)<\/a>","g");
    var m;
    while ((m = re.exec(html))) {
      var title = m[2].trim();
      if (title && title.length > 2 && title.length < 200) {
        items.push({ rank: items.length + 1, title: title, hot: "", url: m[1] });
      }
    }
    console.log("[zhihu] tophub fallback got " + items.length + " items");
    if (!items.length) return { platform: "zhihu", error: "知乎接口被限制，备用源也未能获取数据", items: [] };
    return { platform: "zhihu", items: items };
  } catch (e) {
    return { platform: "zhihu", error: "知乎接口被限制 + 备用源失败: " + e.message, items: [] };
  }
}

async function baidu() {
  try {
    var html = await fetch("https://top.baidu.com/board?tab=realtime", { headers: { Cookie: getCookies("baidu") } });
    var items = [];
    var re = /single-text-ellipsis[^>]*>([^<]+)/g;
    var m,
      rank = 1;
    while ((m = re.exec(html))) {
      var t = m[1].trim();
      if (t && t.length > 1 && t.length < 50)
        items.push({ rank: rank++, title: t, hot: "", url: "" });
    }
    return { platform: "baidu", items: items };
  } catch (e) {
    return { platform: "baidu", error: e.message, items: [] };
  }
}

async function bilibili()
  {
    try {
      var cookie = getCookies("bilibili") || defaultBilibiliCookie();
      var data = await fetchJSON(
        "https://api.bilibili.com/x/web-interface/ranking/v2?rid=0&type=all",
        { headers: { Referer: "https://www.bilibili.com", Cookie: cookie } }
      );
    var list = ((data && data.data && data.data.list) || []);
    return {
      platform: "bilibili",
      items: list.map(function (item, i) {
        var stat = item.stat || {};
        return {
          rank: i + 1,
          title: item.title,
          hot: stat.view
            ? (stat.view / 10000).toFixed(1) + "\u4e07\u64ad\u653e"
            : "",
          tag: item.tname || "",
          url: "https://www.bilibili.com/video/" + item.bvid,
        };
      }),
    };
  } catch (e) {
    return { platform: "bilibili", error: e.message, items: [] };
  }
}

async function toutiao() {
  try {
    var data = await fetchJSON(
      "https://www.toutiao.com/hot-event/hot-board/?origin=toutiao_pc",
      { headers: { Referer: "https://www.toutiao.com", Cookie: getCookies("toutiao") } }
    );
    var list = (data && data.data || []);
    return {
      platform: "toutiao",
      items: list.map(function (item, i) {
        return {
          rank: i + 1,
          title: item.Title || "",
          hot: item.HotValue ? "" + item.HotValue : "",
          url: item.Url || "",
        };
      }),
    };
  } catch (e) {
    return { platform: "toutiao", error: e.message, items: [] };
  }
}


async function tieba() {
  try {
    var html = await fetch("https://tieba.baidu.com/hottopic/browse/topicList?res_type=1&", { headers: { Referer: "https://tieba.baidu.com", Cookie: getCookies("tieba") } });
    var items = [];
    var rank = 1;
    var pos = 0;
    var QT = String.fromCharCode(34);
    while (true) {
      var idx = html.indexOf("class="+QT+"topic-text"+QT, pos);
      if (idx === -1) break;
      var hrefStart = html.lastIndexOf("href="+QT, idx);
      var hrefEnd = html.indexOf(QT, hrefStart + 6);
      var url = hrefStart >= 0 ? html.substring(hrefStart + 6, hrefEnd).replace(/&amp;/g, "&") : "";
      var aEnd = html.indexOf(">", idx);
      var titleEnd = html.indexOf("</a>", aEnd);
      var title = html.substring(aEnd + 1, titleEnd).trim();
      var numIdx = html.indexOf("class="+QT+"topic-num"+QT, titleEnd);
      var hot = "";
      if (numIdx > 0 && numIdx < titleEnd + 200) {
        var numEnd = html.indexOf("</span>", numIdx);
        var numStart = numIdx + 7 + String.fromCharCode(34).length + "topic-num".length + 1 + String.fromCharCode(34).length;
        hot = html.substring(numIdx + 18, numEnd).trim();
      }
      var descIdx = html.indexOf("class="+QT+"topic-top-item-desc"+QT, titleEnd);
      var desc = "";
      if (descIdx > 0 && descIdx < titleEnd + 500) {
        var descEnd = html.indexOf("</p>", descIdx);
        desc = html.substring(descIdx + 30, descEnd).trim();
      }
      if (title) items.push({ rank: rank++, title: title, hot: hot, url: url, desc: desc });
      pos = titleEnd + 4;
    }
    return { platform: "tieba", items: items };
  } catch (e) {
    return { platform: "tieba", error: e.message, items: [] };
  }
}

async function douyin() {
  try {
    var data = await fetchJSON(
      "https://www.douyin.com/aweme/v1/web/hot/search/list/?detail_list=1",
      { headers: { Referer: "https://www.douyin.com/", Cookie: getCookies("douyin") } }
    );
    var list = (
      (data && data.data && data.data.word_list) ||
      []
    );
    return {
      platform: "douyin",
      items: list.map(function (item, i) {
        return {
          rank: i + 1,
          title: item.word || "",
          hot: item.hot_value
            ? (item.hot_value / 10000).toFixed(1) + "\u4e07"
            : "",
          url:
            "https://www.douyin.com/search/" + encodeURIComponent(item.word),
        };
      }),
    };
  } catch (e) {
    return { platform: "douyin", error: e.message, items: [] };
  }
}

var allPlatforms = [
  { name: "tieba", fn: tieba },
  { name: "weibo", fn: weibo },
  { name: "zhihu", fn: zhihu },
  { name: "baidu", fn: baidu },
  { name: "bilibili", fn: bilibili },
  { name: "toutiao", fn: toutiao },
  { name: "douyin", fn: douyin },
];


/* ========== Login Functions ========== */

async function bilibiliGetQRCode() {
  try {
    var data = await fetchJSON("https://passport.bilibili.com/x/passport-login/web/qrcode/generate");
    if (data.code !== 0) return { error: data.message || "failed" };
    return { qrcode_url: data.data.url, qrcode_key: data.data.qrcode_key };
  } catch (e) { return { error: e.message }; }
}

async function bilibiliPollQR(qrcode_key) {
  try {
    var data = await fetchJSON("https://passport.bilibili.com/x/passport-login/web/qrcode/poll?qrcode_key=" + encodeURIComponent(qrcode_key));
    return { code: (data.data && data.data.code) || data.code, message: (data.data && data.data.message) || data.message, url: data.data && data.data.url, refresh_token: data.data && data.data.refresh_token };
  } catch (e) { return { error: e.message }; }
}

var LOGIN_URLS = {
  bilibili: { qr_gen: "https://passport.bilibili.com/x/passport-login/web/qrcode/generate", qr_poll: "https://passport.bilibili.com/x/passport-login/web/qrcode/poll", label: "B站" },
  weibo: { url: "https://weibo.com", label: "微博" },
  zhihu: { url: "https://www.zhihu.com", label: "知乎" },
  baidu: { url: "https://www.baidu.com", label: "百度" },
  toutiao: { url: "https://www.toutiao.com", label: "今日头条" },
  douyin: { url: "https://www.douyin.com", label: "抖音" },
  tieba: { url: "https://tieba.baidu.com", label: "百度贴吧" }
};


async function httpsPost(hostname, urlPath, headers, body) {
  return new Promise(function(resolve, reject) {
    var req = require("https").request({ hostname: hostname, path: urlPath, method: "POST",
      headers: Object.assign({ "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36" }, headers), timeout: 10000 }, function(res) {
      var sc = res.headers["set-cookie"] || [];
      var data = "";
      res.setEncoding("utf-8");
      res.on("data", function(c) { data += c; });
      res.on("end", function() { resolve({ body: data, cookies: sc, status: res.statusCode }); });
    });
    req.on("error", reject);
    req.end(body || "");
  });
}

async function weiboGetQR() {
  try {
    var data = await fetchJSON("https://passport.weibo.com/sso/v2/qrcode/image?entry=sinawap&size=180&_=" + Date.now(), { headers: { Referer: "https://weibo.com/" } });
    if (data.retcode !== 20000000) return { error: data.msg || "failed" };
    return { qrcode_image: data.data.image, qrcode_key: data.data.qrid };
  } catch(e) { return { error: e.message }; }
}

async function weiboPollQR(qrid) {
  try {
    var data = await fetchJSON("https://passport.weibo.com/sso/v2/qrcode/check?entry=sinawap&qrid=" + encodeURIComponent(qrid) + "&_=" + Date.now(), { headers: { Referer: "https://weibo.com/" } });
    if (data.retcode === 20000000) {
      var cookies = [];
      var urls = (data.data && data.data.crossDomainUrlList) || [];
      for (var i = 0; i < urls.length; i++) {
        try { var resp = await fetchHeaders(urls[i]); var sc = resp.headers["set-cookie"] || []; sc.forEach(function(c) { cookies.push(c.split(";")[0]); }); } catch(e) {}
      }
      return { code: 0, message: "success", cookie: cookies.join("; ") };
    }
    return { code: data.retcode, message: data.msg || "" };
  } catch(e) { return { error: e.message }; }
}

var _zhihuSession = null;

async function zhihuGetQR() {
  try {
    var initPage = await new Promise(function(resolve, reject) {
      require("https").get({ hostname: "www.zhihu.com", path: "/", headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36", Accept: "text/html" }, timeout: 10000 }, function(res) {
        res.resume(); res.on("end", function() { resolve(res.headers["set-cookie"] || []); });
      }).on("error", reject);
    });
    var initCookies = initPage.map(function(c) { return c.split(";")[0]; }).join("; ");
    var xsrf = "";
    initPage.forEach(function(c) { var m = c.match(/_xsrf=([^;]+)/); if (m) xsrf = m[1]; });
    var udidResp = await httpsPost("www.zhihu.com", "/udid", {
      Referer: "https://www.zhihu.com/signin", "Content-Type": "application/x-www-form-urlencoded", Cookie: initCookies, "X-Xsrftoken": xsrf
    }, "");
    var d_c0 = udidResp.body.trim();
    var allCookies = initCookies + "; d_c0=" + d_c0;
    var qrResp = await httpsPost("www.zhihu.com", "/api/v3/account/api/login/qrcode", {
      Referer: "https://www.zhihu.com/signin", "Content-Type": "application/x-www-form-urlencoded", Cookie: allCookies, "X-Xsrftoken": xsrf, "X-UDID": d_c0
    }, "");
    var data = JSON.parse(qrResp.body);
    if (data.error) return { error: data.error.message || "failed" };
    if (!data.token) return { error: "failed" };
    _zhihuSession = { cookies: allCookies, xsrf: xsrf, d_c0: d_c0 };
    return { qrcode_url: data.link, qrcode_key: data.token };
  } catch(e) { return { error: e.message }; }
}

async function zhihuPollQR(id) {
  try {
    var sess = _zhihuSession || {};
    var pollResp = await new Promise(function(resolve, reject) {
      require("https").get({ hostname: "www.zhihu.com", path: "/api/v3/account/api/login/qrcode/" + encodeURIComponent(id),
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36", Referer: "https://www.zhihu.com/signin", Cookie: sess.cookies || "", "X-Xsrftoken": sess.xsrf || "", "X-UDID": sess.d_c0 || "" }, timeout: 10000
      }, function(res) {
        var sc = res.headers["set-cookie"] || []; var data = ""; res.setEncoding("utf-8");
        res.on("data", function(c) { data += c; }); res.on("end", function() { resolve({ body: data, cookies: sc }); });
      }).on("error", reject);
    });
    var d = JSON.parse(pollResp.body);
    console.log("[zhihuPollQR] raw:", JSON.stringify(d).substring(0, 200));
    if (d.error) { console.log("[zhihuPollQR] error:", JSON.stringify(d.error)); return { code: d.error.code || -1, message: d.error.message || "" }; }
    if (d.status === "confirmed") {
      var allCookies = (pollResp.cookies || []).map(function(c) { return c.split(";")[0]; });
      if (d.token) allCookies.push("z_c0=" + d.token);
      console.log("[zhihuPollQR] confirmed! cookie-fields=" + allCookies.length);
      return { code: 0, message: "success", cookie: allCookies.join("; ") };
    }
    if (d.code && d.code !== 0) {
      console.log("[zhihuPollQR] api error code=" + d.code);
      return { code: -1, message: d.message || ("zhihu error " + d.code) };
    }
    var statusMap = { created: 86101, scanned: 86090, expired: 86038 };
    return { code: statusMap[d.status] || -1, message: d.status || "" };
  } catch(e) { console.error("[zhihuPollQR] exception:", e.message); return { error: e.message }; }
}

async function baiduGetQR() {
  return { error: "\u8be5\u5e73\u53f0\u9650\u5236\u670d\u52a1\u7aef\u626b\u7801\uff0c\u8bf7\u4f7f\u7528\u5f39\u7a97\u767b\u5f55", suggest_popup: true, login_url: "https://www.baidu.com" };
}
async function baiduPollQR() { return { code: -1, message: "use popup login" }; }

async function tiebaGetQR() {
  return { error: "\u8be5\u5e73\u53f0\u9650\u5236\u670d\u52a1\u7aef\u626b\u7801\uff0c\u8bf7\u4f7f\u7528\u5f39\u7a97\u767b\u5f55", suggest_popup: true, login_url: "https://tieba.baidu.com" };
}
async function tiebaPollQR() { return { code: -1, message: "use popup login" }; }

async function douyinGetQR() {
  return { error: "\u8be5\u5e73\u53f0\u9650\u5236\u670d\u52a1\u7aef\u626b\u7801\uff0c\u8bf7\u4f7f\u7528\u5f39\u7a97\u767b\u5f55", suggest_popup: true, login_url: "https://www.douyin.com" };
}
async function douyinPollQR() { return { code: -1, message: "use popup login" }; }

async function toutiaoGetQR() {
  return { error: "\u8be5\u5e73\u53f0\u9650\u5236\u670d\u52a1\u7aef\u626b\u7801\uff0c\u8bf7\u4f7f\u7528\u5f39\u7a97\u767b\u5f55", suggest_popup: true, login_url: "https://www.toutiao.com" };
}
async function toutiaoPollQR() { return { code: -1, message: "use popup login" }; }
module.exports = {
  allPlatforms: allPlatforms,
  weibo: weibo, zhihu: zhihu, baidu: baidu,
  bilibili: bilibili, toutiao: toutiao, douyin: douyin, tieba: tieba,
  bilibiliGetQRCode: bilibiliGetQRCode, bilibiliPollQR: bilibiliPollQR,
  weiboGetQR: weiboGetQR, weiboPollQR: weiboPollQR,
  zhihuGetQR: zhihuGetQR, zhihuPollQR: zhihuPollQR,
  baiduGetQR: baiduGetQR, baiduPollQR: baiduPollQR,
  douyinGetQR: douyinGetQR, douyinPollQR: douyinPollQR,
  toutiaoGetQR: toutiaoGetQR, toutiaoPollQR: toutiaoPollQR,
  tiebaGetQR: tiebaGetQR, tiebaPollQR: tiebaPollQR,
  getCookies: getCookies, saveCookies: saveCookies,
  LOGIN_URLS: LOGIN_URLS
};