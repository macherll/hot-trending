var PLATFORMS=[
{key:"bilibili",name:"B站",url:"https://www.bilibili.com",icon:"??",hint:"支持扫码登录，也可手动粘贴",hasQR:true},
{key:"weibo",name:"微博",url:"https://weibo.com",icon:"??",hint:"扫码登录或手动粘贴 Cookie",hasQR:true},
{key:"zhihu",name:"知乎",url:"https://www.zhihu.com",icon:"??",hint:"扫码登录或手动粘贴 Cookie",hasQR:true},
{key:"baidu",name:"百度",url:"https://www.baidu.com",icon:"??",hint:"受平台限制，需手动捕获 Cookie",hasQR:true},
{key:"douyin",name:"抖音",url:"https://www.douyin.com",icon:"??",hint:"受平台限制，需手动捕获 Cookie",hasQR:true},
{key:"toutiao",name:"今日头条",url:"https://www.toutiao.com",icon:"??",hint:"受平台限制，需手动捕获 Cookie",hasQR:true},
{key:"tieba",name:"百度贴吧",url:"https://tieba.baidu.com",icon:"??",hint:"受平台限制，需手动捕获 Cookie",hasQR:true}
];

function toast(msg,err){var t=document.getElementById("toast");t.textContent=msg;t.className="toast show"+(err?" err":"");setTimeout(function(){t.className="toast"},2500)}

function buildGrid(data){
var g=document.getElementById("grid");var h="";
PLATFORMS.forEach(function(p){
var hasCk=data[p.key]&&data[p.key].cookie;
var cardCls="card"+(hasCk?" ok":"");
var stCls="card-st "+(hasCk?"st-ok":"st-no");
var stText=hasCk?"? 已捕获":"? 未捕获";
h+="<div class='"+cardCls+"' id='card_"+p.key+"'>";
h+="<div class='card-top'><span class='card-name'>"+p.icon+" "+p.name+"</span>";
h+="<span class='"+stCls+"' id='st_"+p.key+"'>"+stText+"</span></div>";
if(p.hasQR){
  h+="<button class='btn-sm btn-qr' onclick='startQR(\""+p.key+"\")'>?? 扫码登录</button>";
}
h+="<a class='card-link' href='"+p.url+"' target='_blank'>登录 "+p.name+" →</a>";
h+="<div class='card-hint'>"+p.hint+"</div>";
h+="<textarea id='ta_"+p.key+"' placeholder='粘贴 "+p.name+" Cookie'>"+((hasCk?data[p.key].cookie:"")||"")+"</textarea>";
h+="<div class='card-btns'>";
h+="<button class='btn-sm btn-save' onclick='saveOne(\""+p.key+"\")'>?? 保存</button>";
h+="<button class='btn-sm btn-clear' onclick='clearOne(\""+p.key+"\")'>? 清除</button>";
h+="</div></div>";
});
g.innerHTML=h;
}

function loadAll(){fetch("/api/cookies").then(function(r){return r.json()}).then(function(data){buildGrid(data)}).catch(function(e){toast("加载失败: "+e.message,true)})}

function saveOne(key){
var ta=document.getElementById("ta_"+key);
if(!ta)return;
var val=ta.value.trim();
fetch("/api/cookie/"+key,{method:"POST",headers:{"Content-Type":"text/plain"},body:val})
.then(function(r){return r.json()}).then(function(d){
if(d.ok){toast(val?"? "+key+" 已保存":"? "+key+" 已清除");updateCard(key,!!val)}
else{toast("保存失败: "+d.error,true)}
}).catch(function(e){toast("保存失败: "+e.message,true)})
}

function clearOne(key){var ta=document.getElementById("ta_"+key);if(ta)ta.value="";saveOne(key)}

function updateCard(key,hasCk){
var card=document.getElementById("card_"+key);
var st=document.getElementById("st_"+key);
if(card){if(hasCk){card.classList.add("ok")}else{card.classList.remove("ok")}}
if(st){if(hasCk){st.textContent="? 已捕获";st.className="card-st st-ok"}else{st.textContent="? 未捕获";st.className="card-st st-no"}}
}

function clearAll(){
if(!confirm("确认清空所有 Cookie？"))return;
PLATFORMS.forEach(function(p){
var ta=document.getElementById("ta_"+p.key);
if(ta)ta.value="";
fetch("/api/cookie/"+p.key,{method:"POST",headers:{"Content-Type":"text/plain"},body:""});
updateCard(p.key,false)
});
toast("已清空全部")
}

/* ===== QR Login ===== */
var qrTimer=null;

function startQR(platform){
  var wrap=document.getElementById("qrWrap");
  var img=document.getElementById("qrImg");
  var status=document.getElementById("qrStatus");
  var title=document.getElementById("qrTitle");
  var _nm={bilibili:"B站",weibo:"微博",zhihu:"知乎",baidu:"百度",douyin:"抖音",toutiao:"今日头条",tieba:"百度贴吧"};
  var nm=_nm[platform]||platform;

  title.textContent=nm+"扫码登录";
  status.textContent="正在生成二维码...";
  status.className="status";
  wrap.classList.add("show");
  img.src="";
  img.style.display="";

  fetch("/api/qr/"+platform).then(function(r){return r.json()}).then(function(d){
    if(d.suggest_popup){
      showPopupLogin(platform, nm, d.login_url);
      return;
    }
    if(d.error){status.textContent=d.error;status.className="status err";return}
    if(d.qrcode_image){img.src=d.qrcode_image}
    else if(d.qrcode_url){img.src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data="+encodeURIComponent(d.qrcode_url)}
    var _hint={bilibili:"请打开 B站 App 扫描二维码",weibo:"请打开微博 App 扫描二维码",zhihu:"请打开知乎 App 扫描二维码",baidu:"请打开百度 App 扫描二维码",douyin:"请打开抖音 App 扫描二维码",toutiao:"请打开今日头条 App 扫描二维码",tieba:"请打开百度贴吧 App 扫描二维码"};
    status.textContent=_hint[platform]||"请打开 App 扫描二维码";
    status.className="status";
    pollQR(platform,d.qrcode_key);
  }).catch(function(e){status.textContent="生成失败: "+e.message;status.className="status err"})
}

function showPopupLogin(platform, nm, loginUrl){
  var wrap=document.getElementById("qrWrap");
  var img=document.getElementById("qrImg");
  var status=document.getElementById("qrStatus");
  var title=document.getElementById("qrTitle");
  img.style.display="none";
  title.textContent=nm+" 登录";
  var bmCode="javascript:void(function(){var x=new XMLHttpRequest();x.open('POST','http://localhost:3000/api/cookie/"+platform+"',true);x.setRequestHeader('Content-Type','text/plain');x.send(document.cookie);alert('\u2705 "+nm+" Cookie 已捕获！')})()";
  status.innerHTML="<div style='text-align:left;line-height:2;font-size:13px'>"
    +"<p>该平台限制了服务端扫码，需手动获取 Cookie：</p>"
    +"<ol style='margin-left:18px'>"
    +"<li><a href='"+(loginUrl||"#")+"' target='_blank' style='color:#6c5ce7;font-weight:bold'>打开 "+nm+" 登录页面 →</a></li>"
    +"<li>在网站上 <b>登录</b> 你的账号</li>"
    +"<li>登录成功后，按 <b>F12</b> 打开开发者工具，切到 <b>Console</b></li>"
    +"<li>粘贴下方代码并回车：</li>"
    +"<textarea readonly style='width:100%;background:#0d1117;border:1px solid #444;border-radius:6px;color:#0f0;padding:8px;font-size:11px;font-family:monospace;margin:6px 0;min-height:50px;cursor:text' onclick='this.select()'>"
    +"var x=new XMLHttpRequest();x.open('POST','http://localhost:3000/api/cookie/"+platform+"',true);x.setRequestHeader('Content-Type','text/plain');x.send(document.cookie);alert('\u2705 "+nm+" Cookie 已捕获！');"
    +"</textarea>"
    +"<p>显示 <b style='color:#27ae60'>\u2705 Cookie 已捕获</b> 后回到此页面点「重新加载」</p>"
    +"</ol></div>";
  status.className="status";
  wrap.classList.add("show");
}

function pollQR(platform,key){
  if(qrTimer)clearInterval(qrTimer);
  var status=document.getElementById("qrStatus");
  var attempts=0;
  qrTimer=setInterval(function(){
    attempts++;
    if(attempts>60){clearInterval(qrTimer);status.textContent="二维码已过期，请重新扫码";status.className="status err";return}
    fetch("/api/qr/"+platform+"/poll?key="+encodeURIComponent(key)).then(function(r){return r.json()}).then(function(d){
      if(d.code===0&&d.cookie){
        clearInterval(qrTimer);
        status.textContent="登录成功！Cookie 已自动保存";
        status.className="status ok";
        var ta=document.getElementById("ta_"+platform);if(ta)ta.value=d.cookie;
        updateCard(platform,true);
        loadAll();
      }else if(d.code===86038||d.code===3||d.code===50114004){
        clearInterval(qrTimer);
        status.textContent="二维码已过期，请重新扫码";
        status.className="status err";
      }else if(d.code===86090||d.code===2||d.code===50114002){
        status.textContent="已扫码，请在手机上确认登录";
      }else if(d.code===86101||d.code===1||d.code===50114001){
        status.textContent="请打开 App 扫描二维码";
      }
    }).catch(function(){})
  },3000)
}

function closeQR(){
  document.getElementById("qrWrap").classList.remove("show");
  document.getElementById("qrImg").style.display="";
  if(qrTimer)clearInterval(qrTimer);
}

loadAll();