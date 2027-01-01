
(function(){
"use strict";
var SMARTLINK="https://asiafilm.org/4/a94b6b0340372cd20a1033f086a19c17";
var THEMES={
 violet:{head:"#5a3ff0",accent:"#ff5c8a",dot:"#252145",start:"#12b5a5",finish:"#ff5c8a",paper:"#fffefa",soft:"#ece7ff",ink:"#252145"},
 ocean:{head:"#0b6fa4",accent:"#00a6a6",dot:"#12324a",start:"#2e9e5b",finish:"#ff7a45",paper:"#f4fbff",soft:"#dff1fb",ink:"#12324a"},
 berry:{head:"#a4136e",accent:"#ff5d8f",dot:"#43122e",start:"#12b5a5",finish:"#a4136e",paper:"#fff7fb",soft:"#fbe3ef",ink:"#43122e"},
 forest:{head:"#2e7d32",accent:"#f2994a",dot:"#1d3a1e",start:"#f2994a",finish:"#c62828",paper:"#f7fbf2",soft:"#e6f2da",ink:"#1d3a1e"},
 sunny:{head:"#e07b00",accent:"#ffb703",dot:"#4a2f10",start:"#12b5a5",finish:"#e53935",paper:"#fffaf0",soft:"#ffefc9",ink:"#4a2f10"}
};
var SHAPE_TITLES={star:"Connect the dots: Star",heart:"Connect the dots: Heart",house:"Connect the dots: House",rocket:"Connect the dots: Rocket"};
function $(id){return document.getElementById(id);}

/* ---- pure sequence + geometry (also exported for tests) ---- */
function makeSequence(start,end,step){
  step=[1,2,5,10].indexOf(step)>-1?step:1;
  start=Math.round(Number(start)); end=Math.round(Number(end));
  if(!isFinite(start))start=1; if(!isFinite(end))end=start+step*19;
  if(end<start){var t=start;start=end;end=t;}
  var out=[];
  for(var n=start;n<=end&&out.length<120;n+=step)out.push(n);
  return out;
}
function shapeOutline(name){
  var pts=[],i,a,r;
  if(name==="heart"){
    var raw=[];
    for(i=0;i<72;i++){var t=i/72*Math.PI*2;
      var x=16*Math.pow(Math.sin(t),3);
      var y=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);
      raw.push([x,y]);}
    var xs=raw.map(function(p){return p[0];}),ys=raw.map(function(p){return p[1];});
    var minX=Math.min.apply(null,xs),maxX=Math.max.apply(null,xs),minY=Math.min.apply(null,ys),maxY=Math.max.apply(null,ys);
    pts=raw.map(function(p){return [0.10+0.80*(p[0]-minX)/(maxX-minX),0.92-0.84*(p[1]-minY)/(maxY-minY)];});
  }else if(name==="house"){
    pts=[[0.50,0.06],[0.88,0.40],[0.88,0.93],[0.12,0.93],[0.12,0.40]];
  }else if(name==="rocket"){
    pts=[[0.50,0.04],[0.63,0.20],[0.68,0.42],[0.84,0.72],[0.84,0.86],[0.66,0.76],[0.66,0.90],[0.34,0.90],[0.34,0.76],[0.16,0.86],[0.16,0.72],[0.32,0.42],[0.37,0.20]];
  }else{ /* star (default) */
    for(i=0;i<10;i++){a=-Math.PI/2+i*Math.PI/5;r=i%2?0.19:0.44;
      pts.push([0.5+r*Math.cos(a),0.52+r*Math.sin(a)]);}
  }
  return pts;
}
/* Resample a closed outline into n points, evenly spaced by arc length, in order. */
function resampleClosed(outline,n){
  n=Math.max(3,Math.round(n));
  var segs=[],total=0,i;
  for(i=0;i<outline.length;i++){
    var p=outline[i],q=outline[(i+1)%outline.length];
    var len=Math.hypot(q[0]-p[0],q[1]-p[1]);
    segs.push({p:p,q:q,len:len,start:total});total+=len;
  }
  var out=[];
  for(i=0;i<n;i++){
    var d=total*i/n,seg=segs[segs.length-1];
    for(var j=0;j<segs.length;j++){if(d<=segs[j].start+segs[j].len){seg=segs[j];break;}}
    var f=seg.len?Math.min(1,Math.max(0,(d-seg.start)/seg.len)):0;
    out.push([seg.p[0]+(seg.q[0]-seg.p[0])*f,seg.p[1]+(seg.q[1]-seg.p[1])*f]);
  }
  return out;
}
function dotPoints(shape,count){return resampleClosed(shapeOutline(shape),count);}
if(typeof module!=="undefined"&&module.exports){
  module.exports={makeSequence:makeSequence,shapeOutline:shapeOutline,resampleClosed:resampleClosed,dotPoints:dotPoints};
}
if(typeof document==="undefined")return;

/* ---- worksheet drawing ---- */
var state={shape:"star"};
function currentSeq(){
  var start=parseInt($("startNum").value,10),end=parseInt($("endNum").value,10),step=parseInt($("stepSel").value,10);
  var seq=makeSequence(start,end,step),hint="";
  if(seq.length<8){seq=makeSequence(seq[0],seq[0]+step*7,step);hint="Range widened so the picture has at least 8 dots.";}
  if(seq.length>=120&&seq[seq.length-1]<Math.max(start,end))hint="Capped at 120 dots so numbers stay readable.";
  return {seq:seq,step:step,hint:hint};
}
function draw(){
  var cv=$("sheet");if(!cv)return;
  var paper=$("paperSel").value;
  var W=850,H=paper==="a4"?1202:1100;
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
  var ctx=cv.getContext("2d");
  var th=THEMES[$("themeSel").value]||THEMES.violet;
  var title=($("worksheetTitle").value||"").trim()||SHAPE_TITLES[state.shape];
  var info=currentSeq(),seq=info.seq;
  var pts=dotPoints(state.shape,seq.length);
  ctx.fillStyle=th.paper;ctx.fillRect(0,0,W,H);
  /* dotted border */
  ctx.strokeStyle=th.accent;ctx.lineWidth=4;ctx.setLineDash([1,14]);ctx.lineCap="round";
  ctx.strokeRect(26,26,W-52,H-52);ctx.setLineDash([]);
  /* header */
  ctx.fillStyle=th.head;ctx.fillRect(26,26,W-52,128);
  ctx.fillStyle="#ffffff";ctx.textAlign="center";ctx.textBaseline="middle";
  var fs=46;ctx.font="900 "+fs+"px 'Avenir Next','Segoe UI',sans-serif";
  while(ctx.measureText(title).width>W-150&&fs>24){fs-=3;ctx.font="900 "+fs+"px 'Avenir Next','Segoe UI',sans-serif";}
  ctx.fillText(title,W/2,72);
  ctx.font="700 25px 'Avenir Next','Segoe UI',sans-serif";ctx.fillStyle="#ffe9f1";
  ctx.fillText("Connect the dots from "+seq[0]+" to "+seq[seq.length-1]+(info.step>1?", counting by "+info.step+"s":"")+".",W/2,122);
  var top=178;
  if($("nameLine").checked){
    ctx.fillStyle=th.ink;ctx.font="700 24px 'Avenir Next','Segoe UI',sans-serif";ctx.textAlign="left";
    ctx.fillText("Name:",58,top+16);
    ctx.strokeStyle=th.accent;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(150,top+30);ctx.lineTo(470,top+30);ctx.stroke();
    ctx.fillText("Date:",512,top+16);
    ctx.beginPath();ctx.moveTo(592,top+30);ctx.lineTo(W-58,top+30);ctx.stroke();
    top+=58;
  }
  /* shape area (square, centered) */
  var areaW=W-190,areaH=H-top-120,size=Math.min(areaW,areaH);
  var ox=(W-size)/2,oy=top+(areaH-size)/2;
  var px=pts.map(function(p){return [ox+p[0]*size,oy+p[1]*size];});
  /* faint solution lines */
  if($("solutionToggle").checked){
    ctx.strokeStyle="rgba(120,115,160,0.38)";ctx.lineWidth=3;ctx.setLineDash([9,8]);
    ctx.beginPath();
    px.forEach(function(p,i){if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);});
    ctx.closePath();ctx.stroke();ctx.setLineDash([]);
  }
  /* dots + numbers */
  var cx=ox+size/2,cy=oy+size/2;
  var dotR=seq.length>80?5:seq.length>45?6.5:8;
  var numFs=seq.length>80?19:seq.length>45?22:26;
  ctx.font="800 "+numFs+"px 'Avenir Next','Segoe UI',sans-serif";
  px.forEach(function(p,i){
    var prev=px[(i-1+px.length)%px.length],next=px[(i+1)%px.length];
    var tx=next[0]-prev[0],ty=next[1]-prev[1],tl=Math.hypot(tx,ty)||1;
    var nx=-ty/tl,ny=tx/tl;
    if((p[0]-cx)*nx+(p[1]-cy)*ny<0){nx=-nx;ny=-ny;}
    var label=String(seq[i]);
    var off=dotR+numFs*0.62+label.length*4;
    ctx.fillStyle=th.ink;ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(label,p[0]+nx*off,p[1]+ny*off);
    ctx.beginPath();ctx.arc(p[0],p[1],i===0?dotR+3.5:dotR,0,Math.PI*2);
    ctx.fillStyle=i===0?th.start:(i===px.length-1?th.finish:th.dot);ctx.fill();
    if(i===0){ctx.strokeStyle=th.accent;ctx.lineWidth=3;ctx.beginPath();ctx.arc(p[0],p[1],dotR+9,0,Math.PI*2);ctx.stroke();}
  });
  /* footer */
  ctx.fillStyle=th.ink;ctx.globalAlpha=0.65;ctx.font="700 20px 'Avenir Next','Segoe UI',sans-serif";ctx.textAlign="center";
  ctx.fillText("Start at the green dot  •  DotQuest dot-to-dot worksheet",W/2,H-58);
  ctx.globalAlpha=1;
  $("infoLine").textContent=seq.length+" dots  •  "+seq[0]+" to "+seq[seq.length-1]+"  •  counting by "+info.step+(info.step===1?"":"s");
  $("rangeHint").textContent=info.hint;
  save();
}
function save(){try{var d={shape:state.shape};
  ["worksheetTitle","startNum","endNum","stepSel","themeSel","paperSel"].forEach(function(id){d[id]=$(id).value;});
  d.solution=$("solutionToggle").checked;d.nameLine=$("nameLine").checked;
  localStorage.setItem("dotquest_v1",JSON.stringify(d));}catch(e){}}
function load(){try{var d=JSON.parse(localStorage.getItem("dotquest_v1")||"null");if(!d)return;
  if(SHAPE_TITLES[d.shape])state.shape=d.shape;
  ["worksheetTitle","startNum","endNum","stepSel","themeSel","paperSel"].forEach(function(id){if(d[id]!==undefined)$(id).value=d[id];});
  if(d.solution!==undefined)$("solutionToggle").checked=!!d.solution;
  if(d.nameLine!==undefined)$("nameLine").checked=!!d.nameLine;
  }catch(e){}}
function syncShapeChips(){document.querySelectorAll("[data-shape]").forEach(function(b){
  b.classList.toggle("active",b.dataset.shape===state.shape);});}

/* ---- download gate (PDF/PNG gated, print ungated) ---- */
var pendingDownload=null;
function loadGateAd(){var el=document.getElementById('gateAdSlot');if(!el)return;el.innerHTML='<div class="ad-label">Advertisement</div>';window.atOptions={key:'be7ffe4332e1e87ba5976d1004d75a06',format:'iframe',height:250,width:300,params:{}};var s=document.createElement('script');s.src='https://www.highperformanceformat.com/be7ffe4332e1e87ba5976d1004d75a06/invoke.js';el.appendChild(s);}
function openGate(kind){loadGateAd();pendingDownload=kind;$("gateModal").classList.add("open");$("gateStep2").disabled=true;$("gateStep2").textContent="Step 2: Download "+kind.toUpperCase();}
function closeGate(){$("gateModal").classList.remove("open");pendingDownload=null;}
function fileBase(){return "dot-to-dot-"+state.shape;}
function doDownload(){
  var cv=$("sheet");
  if(pendingDownload==="png"){
    cv.toBlob(function(b){var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=fileBase()+".png";a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},4000);},"image/png");
  }else{
    if(window.jspdf&&window.jspdf.jsPDF){
      var a4=$("paperSel").value==="a4";
      var doc=new window.jspdf.jsPDF({orientation:"portrait",unit:"mm",format:a4?"a4":"letter"});
      var pw=a4?210:216,ph=a4?297:279;
      doc.addImage(cv.toDataURL("image/png"),"PNG",8,8,pw-16,ph-16);
      doc.save(fileBase()+".pdf");
    }else{printSheet();}
  }
  closeGate();
}
function printSheet(){
  var cv=$("sheet");var w=window.open("","_blank");
  if(!w){window.print();return;}
  var size=$("paperSel").value==="a4"?"A4":"letter";
  w.document.write("<html><head><title>Dot-to-Dot Worksheet</title><style>@page{size:"+size+" portrait;margin:8mm}body{margin:0;text-align:center}img{max-width:100%;max-height:100%}</style></head><body><img src='"+cv.toDataURL("image/png")+"' onload='setTimeout(function(){window.print()},200)'></body></html>");
  w.document.close();
}
document.addEventListener("DOMContentLoaded",function(){
  if(!$("sheet"))return;
  load();syncShapeChips();draw();
  ["worksheetTitle","startNum","endNum","stepSel","themeSel","paperSel"].forEach(function(id){
    $(id).addEventListener("input",draw);$(id).addEventListener("change",draw);});
  ["solutionToggle","nameLine"].forEach(function(id){$(id).addEventListener("change",draw);});
  document.querySelectorAll("[data-shape]").forEach(function(b){b.addEventListener("click",function(){
    var oldTitle=SHAPE_TITLES[state.shape];
    state.shape=b.dataset.shape;syncShapeChips();
    if(!$("worksheetTitle").value.trim()||$("worksheetTitle").value.trim()===oldTitle)
      $("worksheetTitle").value=SHAPE_TITLES[state.shape];
    draw();});});
  document.querySelectorAll("[data-preset]").forEach(function(b){b.addEventListener("click",function(){
    var p=b.dataset.preset.split(",");
    $("startNum").value=p[0];$("endNum").value=p[1];$("stepSel").value=p[2];draw();});});
  $("btnPrint").addEventListener("click",printSheet);
  $("btnPdf").addEventListener("click",function(){openGate("pdf");});
  $("btnPng").addEventListener("click",function(){openGate("png");});
  $("gateStep1").addEventListener("click",function(){window.open(SMARTLINK,"_blank","noopener");$("gateStep2").disabled=false;});
  $("gateStep2").addEventListener("click",doDownload);
  $("gateClose").addEventListener("click",closeGate);
  $("gateModal").addEventListener("click",function(e){if(e.target===this)closeGate();});
});
})();
