var allItems=[],currentFilter="all",pageSize=20,currentPage=1;
var autoTimer=null,countdownTimer=null,countdownSec=0;
function buildList(d){allItems=[];var i=1;d.platforms.forEach(function(p){(p.items||[]).forEach(function(it){allItems.push({idx:i,pn:p.name,t:it.title,h:it.hot||"",u:it.url||"",r:it.rank,d:it.desc||""});i++})})}
function esc(s){return s?s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"):""}
function getFilteredList(){return currentFilter==="all"?allItems:allItems.filter(function(x){return x.pn===currentFilter})}
function init(){try{var saved=localStorage.getItem("ht_theme");if(saved)document.body.className=saved;var pri=localStorage.getItem("ht_pri");if(pri)document.documentElement.style.setProperty("--pri",pri)}catch(e){}var ts=DATA.timestamp||"";document.getElementById("ts").textContent="\u6570\u636e\u65f6\u95f4: "+ts.replace("T"," ").replace("Z","");buildList(DATA);buildTabs();render();if(typeof SERVER_MODE!=="undefined"&&SERVER_MODE){setAutoInterval("300000")}}
function buildTabs(){var names=["all"];DATA.platforms.forEach(function(p){if((p.items||[]).length>0)names.push(p.name)});var el=document.getElementById("tabs");el.innerHTML="";names.forEach(function(n){var b=document.createElement("button");b.className="tb"+(n==="all"?" on":"");b.textContent=n==="all"?"\u5168\u90e8":n;b.onclick=function(){currentFilter=n;currentPage=1;document.querySelectorAll(".tb").forEach(function(x){x.classList.remove("on")});b.classList.add("on");render()};el.appendChild(b)})}
function setPageSize(n){pageSize=n;currentPage=1;render()}
function setPage(p){currentPage=p;render()}
function render(){var list=getFilteredList();var total=list.length;var totalPages=Math.ceil(total/pageSize)||1;if(currentPage>totalPages)currentPage=totalPages;var start=(currentPage-1)*pageSize;var end=Math.min(start+pageSize,total);var pageItems=list.slice(start,end);var el=document.getElementById("list");document.getElementById("count").textContent="\u5171 "+total+" \u6761 | \u7b2c "+currentPage+"/"+totalPages+" \u9875";if(!list.length){el.innerHTML="<div class=\"em\">\u6682\u65e0\u6570\u636e</div>";document.getElementById("pager").innerHTML="";return}
var h="";pageItems.forEach(function(it){h+="<div class=\"it\" onclick=\"showDetail("+it.idx+")\"><div class=\"n\">"+it.idx+"</div><div class=\"b\"><div class=\"t\">"+esc(it.t)+"</div><div class=\"m\"><span class=\"ptag\">"+esc(it.pn)+"</span>"+(it.h?"<span class=\"htag\">"+esc(it.h)+"</span>":"")+"</div></div></div>"});el.innerHTML=h;
document.getElementById("numIn").max=allItems.length;
var pg="";
pg+="<button class=\"pgb\" onclick=\"setPage(1)\""+(currentPage===1?" disabled":"")+">\u00ab</button>";
pg+="<button class=\"pgb\" onclick=\"setPage("+(currentPage-1)+")\""+(currentPage===1?" disabled":"")+">\u2039</button>";
var s=Math.max(1,currentPage-3);var e=Math.min(totalPages,currentPage+3);if(s>1)pg+="<span class=\"pgd\">...</span>";for(var i=s;i<=e;i++){pg+="<button class=\"pgb"+(i===currentPage?" pga":"")+"\" onclick=\"setPage("+i+")\">"+i+"</button>"}if(e<totalPages)pg+="<span class=\"pgd\">...</span>";
pg+="<button class=\"pgb\" onclick=\"setPage("+(currentPage+1)+")\""+(currentPage===totalPages?" disabled":"")+">\u203a</button>";
pg+="<button class=\"pgb\" onclick=\"setPage("+totalPages+")\""+(currentPage===totalPages?" disabled":"")+">\u00bb</button>";
pg+="<select class=\"pgs\" onchange=\"setPageSize(parseInt(this.value))\">";
[20,50,100,300].forEach(function(n){pg+="<option value=\""+n+"\""+(pageSize===n?" selected":"")+">"+n+"\u6761/\u9875</option>"});
pg+="</select>";
document.getElementById("pager").innerHTML=pg}
function goDetail(){var v=parseInt(document.getElementById("numIn").value);if(isNaN(v)||v<1||v>allItems.length){alert("\u8bf7\u8f93\u5165 1~"+allItems.length+" \u4e4b\u95f4\u7684\u5e8f\u53f7");return}showDetail(v)}
function showDetail(idx){var it=allItems[idx-1];if(!it)return;var m=document.getElementById("modal");var h="<button class=\"cb\" onclick=\"closeModal()\">\u2715</button><h3>#"+it.idx+" "+esc(it.t)+"</h3><div class=\"fd\"><b>\u5e73\u53f0\uff1a</b>"+esc(it.pn)+"</div><div class=\"fd\"><b>\u5e73\u53f0\u6392\u540d\uff1a</b>\u7b2c "+it.r+" \u540d</div><div class=\"fd\"><b>\u70ed\u5ea6\uff1a</b>"+(it.h||"\u65e0")+"</div>"+(it.d?"<div class=\"fd\"><b>\u6458\u8981\uff1a</b>"+esc(it.d)+"</div>":"");if(it.u){var bv=it.u.match(/bilibili\.com\/video\/([^\/?\s]+)/);if(bv){h+="<div class=\"vid\"><iframe src=\"https://player.bilibili.com/player.html?bvid="+bv[1]+"&high_quality=1&autoplay=1\" allowfullscreen allow=\"autoplay;fullscreen\"></iframe></div>"}else{h+="<div class=\"vid\"><iframe src=\""+esc(it.u)+"\" allowfullscreen sandbox=\"allow-scripts allow-same-origin allow-popups allow-forms\"></iframe></div><div id=\"fbWrap\" style=\"display:none;text-align:center;padding:20px\"><button class=\"pbtn\" onclick=\"window.open('"+it.u.replace(/'/g,"%27")+"','_blank')\">\ud83c\udfac \u6253\u5f00\u539f\u9875</button></div>"}}m.innerHTML=h;document.getElementById("overlay").classList.add("show");if(it.u&&!it.u.match(/bilibili\.com\/video/)){setTimeout(function(){var f=m.querySelector("iframe");if(f){try{f.contentWindow.document}catch(e){f.style.display="none";var fb=document.getElementById("fbWrap");if(fb)fb.style.display="block"}}},3000)}}
function closeModal(){document.getElementById("overlay").classList.remove("show")}
function applyTheme(t){document.body.className=t;try{localStorage.setItem("ht_theme",t)}catch(e){}}
function setTheme(t){applyTheme(t)}
function setCust(c){applyTheme("");document.documentElement.style.setProperty("--pri",c);try{localStorage.setItem("ht_pri",c)}catch(e){}}
function manualRefresh(){if(typeof SERVER_MODE==="undefined"||!SERVER_MODE){alert("\u8bf7\u5148\u8fd0\u884c server.js\u670d\u52a1");return}var btn=document.getElementById("refreshBtn");btn.disabled=true;btn.textContent="\u5237\u65b0\u4e2d...";fetch("/api/refresh").then(function(r){return r.json()}).then(function(d){return fetch("/api/data")}).then(function(r){return r.json()}).then(function(d){DATA=d;var ts=d.timestamp||"";document.getElementById("ts").textContent="\u6570\u636e\u65f6\u95f4: "+ts.replace("T"," ").replace("Z","");buildList(d);buildTabs();currentPage=1;render();btn.disabled=false;btn.textContent="\ud83d\udd04 \u5237\u65b0";startCountdown()}).catch(function(e){btn.disabled=false;btn.textContent="\ud83d\udd04 \u5237\u65b0";alert("\u5237\u65b0\u5931\u8d25: "+e.message)})}
function setAutoInterval(val){if(typeof SERVER_MODE==="undefined"||!SERVER_MODE)return;var ms=parseInt(val);fetch("/api/interval/"+ms);if(autoTimer)clearInterval(autoTimer);if(countdownTimer)clearInterval(countdownTimer);if(ms>0){countdownSec=Math.floor(ms/1000);startCountdown();autoTimer=setInterval(function(){fetch("/api/data").then(function(r){return r.json()}).then(function(d){DATA=d;var ts=d.timestamp||"";document.getElementById("ts").textContent="\u6570\u636e\u65f6\u95f4: "+ts.replace("T"," ").replace("Z","");buildList(d);buildTabs();currentPage=1;render();countdownSec=Math.floor(ms/1000)})},ms)}else{document.getElementById("nextRefresh").textContent=""}}
function startCountdown(){if(countdownTimer)clearInterval(countdownTimer);var sel=document.getElementById("intervalSel");var ms=parseInt(sel.value);if(ms<=0){document.getElementById("nextRefresh").textContent="";return}
countdownSec=Math.floor(ms/1000);
countdownTimer=setInterval(function(){countdownSec--;if(countdownSec<0)countdownSec=Math.floor(ms/1000);var m=Math.floor(countdownSec/60);var s=countdownSec%60;document.getElementById("nextRefresh").textContent="\u4e0b\u6b21\u5237\u65b0: "+m+":"+(s<10?"0":"")+s},1000)}
function importFile(input){var f=input.files[0];if(!f)return;var r=new FileReader();r.onload=function(e){try{var d=JSON.parse(e.target.result);if(!d.platforms)throw new Error("\u683c\u5f0f\u9519\u8bef");DATA=d;currentPage=1;document.getElementById("ts").textContent="\u6570\u636e\u65f6\u95f4: "+(d.timestamp||"").replace("T"," ").replace("Z","");buildList(d);buildTabs();render();alert("\u5bfc\u5165\u6210\u529f\uff0c\u5171 "+allItems.length+" \u6761")}catch(err){alert("\u5bfc\u5165\u5931\u8d25: "+err.message)}};r.readAsText(f,"utf-8")}
document.getElementById("numIn").addEventListener("keydown",function(e){if(e.key==="Enter")goDetail()});
document.addEventListener("keydown",function(e){if(e.key==="Escape")closeModal()});

/* Cookie panel */
var CK_PLATFORMS=[
  {key:"weibo",name:"\u5fae\u535a",url:"https://weibo.com",icon:"\ud83d\udce8"},
  {key:"zhihu",name:"\u77e5\u4e4e",url:"https://www.zhihu.com",icon:"\ud83d\udca1"},
  {key:"baidu",name:"\u767e\u5ea6",url:"https://www.baidu.com",icon:"\ud83d\udd0d"},
  {key:"bilibili",name:"B\u7ad9",url:"https://www.bilibili.com",icon:"\ud83c\udfac"},
  {key:"toutiao",name:"\u4eca\u65e5\u5934\u6761",url:"https://www.toutiao.com",icon:"\ud83d\udcf0"},
  {key:"douyin",name:"\u62b6\u97f3",url:"https://www.douyin.com",icon:"\ud83c\udfa4"},
  {key:"tieba",name:"\u767e\u5ea6\u8d34\u5427",url:"https://tieba.baidu.com",icon:"\ud83d\udcac"}
];
function ckToast(msg,err){var t=document.getElementById("ckToast");if(!t)return;t.textContent=msg;t.className="ck-toast show"+(err?" err":"");setTimeout(function(){t.className="ck-toast"},2000)}
function toggleCookiePanel(){var p=document.getElementById("ckPanel");var btn=document.getElementById("ckToggle");if(!p)return;if(p.classList.contains("show")){p.classList.remove("show");if(btn)btn.classList.remove("open")}else{p.classList.add("show");if(btn)btn.classList.add("open");loadCookieStatus()}}
function loadCookieStatus(){fetch("/api/cookies").then(function(r){return r.json()}).then(function(d){CK_PLATFORMS.forEach(function(p){var st=document.getElementById("ckst_"+p.key);var ta=document.getElementById("ckta_"+p.key);if(st){if(d[p.key]&&d[p.key].cookie){st.textContent="\u2705 \u5df2\u6355\u83b7";st.className="ck-st ok"}else{st.textContent="\u274c \u672a\u6355\u83b7";st.className="ck-st no"}}if(ta){ta.value=(d[p.key]&&d[p.key].cookie)||""}})}).catch(function(){})}
function savePlatformCookie(key){var ta=document.getElementById("ckta_"+key);if(!ta)return;var val=ta.value.trim();fetch("/api/cookie/"+key,{method:"POST",headers:{"Content-Type":"text/plain"},body:val}).then(function(r){return r.json()}).then(function(d){if(d.ok){ckToast(val?"\u2705 "+key+" \u5df2\u4fdd\u5b58":"\u2705 "+key+" \u5df2\u6e05\u9664");loadCookieStatus()}else{ckToast("\u4fdd\u5b58\u5931\u8d25: "+d.error,true)}}).catch(function(e){ckToast("\u4fdd\u5b58\u5931\u8d25: "+e.message,true)})}
function clearPlatformCookie(key){var ta=document.getElementById("ckta_"+key);if(ta)ta.value="";savePlatformCookie(key)}
function getCookieFromBrowser(key){var pl=CK_PLATFORMS.find(function(x){return x.key===key});if(!pl)return "";var all=document.cookie;if(all&&all.length>2)return all;return ""}function autoCaptureOne(key){var ck=getCookieFromBrowser(key);if(!ck){ckToast("\u274c "+key+" cookie not found",true);return}fetch("/api/cookie/"+key,{method:"POST",headers:{"Content-Type":"text/plain"},body:ck}).then(function(r){return r.json()}).then(function(d){if(d.ok){ckToast("\u2705 "+key+" cookie saved");loadCookieStatus()}else{ckToast("fail:"+d.error,true)}}).catch(function(e){ckToast("fail:"+e.message,true)})}function autoCaptureAll(){var batch={};fetch("/api/cookies").then(function(r){return r.json()}).then(function(ex){CK_PLATFORMS.forEach(function(p){if(ex[p.key]&&ex[p.key].cookie)return;var ck=getCookieFromBrowser(p.key);if(ck)batch[p.key]=ck});if(!Object.keys(batch).length){ckToast("no new cookie");return}fetch("/api/auto-capture-all",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({cookies:batch})}).then(function(r){return r.json()}).then(function(d){if(d.ok){ckToast("\u2705 got "+d.saved.length+" cookies");loadCookieStatus()}else{ckToast(d.error,true)}}).catch(function(e){ckToast(e.message,true)})})}
function ckAfterRefresh(){if(document.getElementById("ckPanel")&&document.getElementById("ckPanel").classList.contains("show"))loadCookieStatus()}
function buildCkGrid(){
  var g=document.getElementById("ckGrid");if(!g)return;
  var h="";
  CK_PLATFORMS.forEach(function(p){
    h+="<div class='ck-card'>";
    h+="<div class='ck-top'><span class='ck-name'>"+p.icon+" "+p.name+"</span>";
    h+="<span class='ck-st no' id='ckst_"+p.key+"'>\u274c \u672a\u6355\u83b7</span></div>";
    h+="<a class='ck-link' href='"+p.url+"' target='_blank'>"+p.url+" \u2192</a>";
    h+="<textarea id='ckta_"+p.key+"' placeholder='\u7c98\u8d34 "+p.name+" Cookie'></textarea>";
    h+="<div class='ck-acts'>";
h+="<button class='ck-save' onclick='autoCaptureOne(\x22"+p.key+"\x22)'>閴?auto</button>";
    h+="<button class='ck-save' onclick='savePlatformCookie(\x22"+p.key+"\x22)'>\ud83d\udcbe \u4fdd\u5b58</button>";
    h+="<button class='ck-del' onclick='clearPlatformCookie(\x22"+p.key+"\x22)'>\u2715 \u6e05\u9664</button>";
    h+="</div></div>";
  });
  g.innerHTML=h;
var bar=document.createElement('div');bar.id='ckBatchBar';bar.style.cssText='text-align:center;margin-top:12px';bar.innerHTML="<button class='ck-save' onclick='autoCaptureAll()'>batch</button>";g.parentNode.insertBefore(bar,g.nextSibling);
}
init();
