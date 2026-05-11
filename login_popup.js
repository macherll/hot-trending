/* ===== Popup Login for blocked platforms ===== */
function startPopup(platform){
  var wrap=document.getElementById("qrWrap");
  var img=document.getElementById("qrImg");
  var status=document.getElementById("qrStatus");
  var title=document.getElementById("qrTitle");
  var _nm={bilibili:"B站",weibo:"微博",zhihu:"知乎",baidu:"百度",douyin:"抖音",toutiao:"今日头条",tieba:"百度贴吧"};
  var _url={bilibili:"https://www.bilibili.com",weibo:"https://weibo.com",zhihu:"https://www.zhihu.com",baidu:"https://www.baidu.com",douyin:"https://www.douyin.com",toutiao:"https://www.toutiao.com",tieba:"https://tieba.baidu.com"};
  var nm=_nm[platform]||platform;
  var url=_url[platform]||"";
  title.textContent=nm+" 弹窗登录";
  img.style.display="none";
  status.innerHTML="<div style='text-align:left;line-height:2'>"
    +"<p>该平台限制了服务端扫码，请使用以下方式：</p>"
    +"<ol style='margin-left:18px'>"
    +"<li><a href='"+url+"' target='_blank' style='color:#6c5ce7;font-weight:bold'>点击打开 "+nm+" →</a></li>"
    +"<li>在网站上 <b>登录</b> 你的账号</li>"
    +"<li>登录成功后，按 <b>F12</b> 打开开发者工具</li>"
    +"<li>切换到 <b>Console（控制台）</b> 标签</li>"
    +"<li>粘贴以下代码并回车：</li>"
    +"<textarea readonly style='width:100%;background:#0d1117;border:1px solid #444;border-radius:6px;color:#0f0;padding:8px;font-size:11px;font-family:monospace;margin:6px 0;min-height:40px'>"
    +"var x=new XMLHttpRequest();x.open('POST','http://localhost:3000/api/cookie/"+platform+"',true);x.setRequestHeader('Content-Type','text/plain');x.send(document.cookie);alert('\u2705 "+nm+" Cookie 已捕获！');"
    +"</textarea>"
    +"<li>显示 <b style='color:#27ae60'>\u2705 Cookie 已捕获</b> 后回来点「重新加载」</li>"
    +"</ol></div>";
  status.className="status";
  wrap.classList.add("show");
}

function closeQR(){
  document.getElementById("qrWrap").classList.remove("show");
  document.getElementById("qrImg").style.display="";
  if(qrTimer)clearInterval(qrTimer);
}