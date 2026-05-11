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
    if (d.error) return { code: d.error.code || -1, message: d.error.message || "" };
    if (d.status === "confirmed") {
      var allCookies = (pollResp.cookies || []).map(function(c) { return c.split(";")[0]; });
      if (d.token) allCookies.push("z_c0=" + d.token);
      return { code: 0, message: "success", cookie: allCookies.join("; ") };
    }
    var statusMap = { created: 86101, scanned: 86090, expired: 86038 };
    return { code: statusMap[d.status] || -1, message: d.status || "" };
  } catch(e) { return { error: e.message }; }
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