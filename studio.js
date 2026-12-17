"use strict";
const $=id=>document.getElementById(id);
const canvas=$("yard"), ctx=canvas.getContext("2d");
const rows=DATA.blocks;
const palette={normal:"#a5eebc",limited:"#f2bd84",out:"#ef8678"};
const ink={slab:["#324544","#253735","#243431"],
  box:["#c3d4c4","#829989","#9faf9f"], top:["#a0c7cb","#64888e","#6e9ea0"],
  pcs:["#36545a","#23383e","#2b4950"], metal:["#52706f","#2d494a","#39595c"],
  tx:["#76918a","#485c55","#56746c"], ops:["#8f9a82","#56675b","#65776b"],
  dark:["#244249","#163036","#1d3539"]};
const geometry=[],labels=[];
const camera={yaw:-.53, pitch:.60};
let selected=2, current=null, panels=[], scale=1, cx=0,cy=0, timer=null, drag=null;
const add=(asset,x,y,z,w,d,h,mat)=>geometry.push({asset,x,y,z,w,d,h,mat});
const place=()=>{
 rows.forEach((b,j)=>{
   const {x,y}=b;
   add(j,x-2,y-2,0,25,21,.33,"slab");
   for(let r=0;r<3;r++)for(let c=0;c<4;c++){
     let a=x+c*5.6,d=y+r*5.55;
     add(j,a,d,.33,4.65,3.38,2.08,"box");
     add(j,a+.23,d+.28,2.42,1.6,1.06,.16,"top");
     add(j,a+3.6,d+3.39,.61,.56,.06,1.27,"dark");
   }
   for(let i=0;i<2;i++){
     const a=x+4+i*12;
     add(j,a,y+16,.33,4.6,2.4,1.73,"pcs");
     add(j,a+.37,y+18.4,.56,.45,.07,1.2,"top");
   }
   labels.push({asset:j,p:[x+10,y+8,4.6],label:b.id});
 });
 const s=8;
 add(s,140,17,0,38,55,.35,"slab");
 add(s,142,19,.35,9,8,3.9,"ops"); // station services building
 add(s,142,19,4.25,9,8,.33,"metal");
 for(let k=0;k<2;k++){
  const y=34+19*k;
  add(s,147,y,.35,10,10,.42,"metal");
  add(s,148,y+2,.77,7.5,5.8,3.9,"tx");
  add(s,148.5,y+3,4.67,6.5,3.4,.8,"tx");
  for(let i=0;i<7;i++)add(s,148.4+i*1.04,y+7.8,.91,.35,1.5,2.85,"metal");
  for(let i=0;i<3;i++){
   add(s,149.1+i*2.1,y+3.5,5.45,.58,.56,1.57,"top");
   add(s,149.05+i*2.1,y+3.45,6.4,.68,.66,.11,"dark");
  }
 }
 for(let i=0;i<3;i++){
  const y=31+i*15;
  add(s,162,y,.35,.55,.55,8.8,"metal");
  add(s,173,y,.35,.55,.55,8.8,"metal");
  add(s,161.6,y,8.85,12.2,.5,.45,"metal");
  for(let k=0;k<3;k++){
    add(s,164+k*3,y-.1,7.3,.26,.36,1.55,"top");
    add(s,164+k*3,y+4,.35,.4,.4,4.15,"metal");
    add(s,163.8+k*3,y+3.8,4.5,.75,.75,1.2,"top");
  }
 }
 for(let t=0;t<=9;t++){
   const y=17+t*6.12;
   for(const x of [140,178])add(s,x,y,.35,.20,.20,1.8,"metal");
 }
 labels.push({asset:8,p:[158,27,9],label:"SUBSTATION"});
};
place();
function project(x,y,z){
 const a=x-89,b=y-46,c=Math.cos(camera.yaw),s=Math.sin(camera.yaw);
 const u=a*c-b*s,v=a*s+b*c;
 return [cx+u*scale,cy+(v*Math.sin(camera.pitch)-z*Math.cos(camera.pitch))*scale,
         v*Math.cos(camera.pitch)+z*Math.sin(camera.pitch)];
}
function polygon(points,fill,stroke,width=.55){
 ctx.beginPath();
 points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 ctx.closePath();ctx.fillStyle=fill;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function plane(x,y,w,d,fill,stroke){
 polygon([[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(([a,b])=>project(a,b,0)),fill,stroke);
}
function beam(a,b,color,width=1,dash=[]){
 const [x,y]=project(...a),[u,v]=project(...b);
 ctx.beginPath();ctx.setLineDash(dash);ctx.moveTo(x,y);ctx.lineTo(u,v);
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();ctx.setLineDash([]);
}
function state(j){
 const b=current.blocks[j];
 return !b || b.factor>=1?"normal":b.factor===0?"out":"limited";
}
function renderYard(){
 const W=canvas.clientWidth,H=canvas.clientHeight;
 if(W<5||H<5)return;
 const ratio=Math.min(2,window.devicePixelRatio||1);
 if(canvas.width!==Math.round(W*ratio)||canvas.height!==Math.round(H*ratio)){
   canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);
 }
 ctx.setTransform(ratio,0,0,ratio,0,0);
 const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,"#122c31");grad.addColorStop(1,"#0d191c");
 ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 scale=Math.min(W/211,H/123);cx=W*.5;cy=H*.53;
 plane(-5,3,190,88,"#213735","#416767");
 plane(0,14,179,65,"#384943","#526558");
 plane(0,45,178,7,"#233638");plane(132,14,7,66,"#233638");
 plane(138,15,42,59,"#425350","#59706a");
 beam([0,49,0],[178,49,0],"#76978d",.7,[4,4]);
 beam([135,15,0],[135,79,0],"#76978d",.7,[4,4]);
 for(let i=0;i<4;i++){
   const pair=[i*2,i*2+1],a=rows[pair[0]],b=rows[pair[1]];
   const hue=pair.some(j=>state(j)==="out")?palette.out:"#78a999";
   for(const q of [a,b])beam([q.x+9,q.y+19,0],[q.x+9,49,0],hue,1.05,[3,2]);
   beam([Math.min(a.x,b.x)+9,49,0],[140,49,0],hue,.9,[3,2]);
 }
 const faces=[];
 const sides=[[[0,1,2,3],0],[[0,1,5,4],1],[[1,2,6,5],2],[[2,3,7,6],1],[[3,0,4,7],2]];
 for(const o of geometry){
   const {asset,x,y,z,w,d,h,mat}=o;
   // Top winding is positive. Side winding follows adjacent edges outward.
   const corners=[[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h],
                  [x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]].map(v=>project(...v));
   for(const [ids,face] of sides){
     const pts=ids.map(i=>corners[i]);
     const [a,b,c]=pts;
     const winding=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
     if(face!==0 && winding>=0)continue;
     const depth=pts.reduce((t,p)=>t+p[2],0)/4;
     const mode=state(asset),paint=ink[mat][face];
     const outline=asset===selected?"#b6ffe0":(mode==="out"?"#bc6b62":mode==="limited"?"#c69b63":"#112d2b");
     faces.push({asset,pts,paint,outline,depth});
   }
 }
 faces.sort((a,b)=>a.depth-b.depth);
 for(const f of faces)polygon(f.pts,f.paint,f.outline,f.asset===selected?.92:.43);
 panels=faces;
 for(const l of labels){
   const [x,y]=project(...l.p);
   const hue=palette[state(l.asset)];
   ctx.font=(W<520?"9px":"11px")+" ui-monospace, monospace";
   const tw=ctx.measureText(l.label).width+12;
   ctx.fillStyle="#122326";ctx.fillRect(x-tw/2,y-10,tw,16);
   ctx.fillStyle=hue;ctx.textAlign="center";ctx.fillText(l.label,x,y+1);
 }
}
function hit(px,py){
 for(let j=panels.length-1;j>=0;j--){
   const {pts,asset}=panels[j];let inside=false;
   for(let k=0,l=pts.length-1;k<pts.length;l=k++){
     const [x,y]=pts[k],[u,v]=pts[l];
     if((y>py)!==(v>py) && px<(u-x)*(py-y)/(v-y)+x)inside=!inside;
   }
   if(inside)return asset;
 }
 return null;
}
function detail(){
 const j=selected, c=rows[j], b=current.blocks[j];
 $("asset-title").textContent=c?"Block "+c.id:"Collector substation";
 $("equip").textContent=c?"12 Samsung SDI containers · 2 GE PCS skids":"Two transformer bays · four collector feeders";
 const s=$("status"), mode=state(j);
 s.className="state "+({out:"out",limited:"warn",normal:""}[mode]);
 s.textContent=c?{out:"FEEDER UNAVAILABLE",limited:"THERMALLY DERATED",normal:"ONLINE"}[mode]:"COLLECTOR OVERVIEW";
 const stats=c?[["Feeder",c.feeder],["Dispatch",b.mw.toFixed(2)+" MW"],["Available",b.limit.toFixed(2)+" MW"],
   ["Stored energy",b.mwh.toFixed(2)+" MWh"],["End-of-step SoC",(100*b.mwh/c.capacity).toFixed(1)+"%"]]:
   [["Feeders affected",new Set(rows.filter((_,i)=>current.blocks[i].factor===0).map(r=>r.feeder)).size+" / 4"],
    ["Dispatch",current.delivered.toFixed(2)+" MW"],["Available",current.available.toFixed(2)+" MW"],
    ["Active constraints",current.active.length]];
 $("details").innerHTML=stats.map(([key,value])=>"<div><dt>"+key+"</dt><dd>"+value+"</dd></div>").join("");
 document.querySelectorAll("[data-asset]").forEach(btn=>btn.setAttribute("aria-pressed",Number(btn.dataset.asset)===j));
}
function chart(own,other,t){
 const x=m=>42+m*(737/DATA.duration),y=m=>125-m*3.05;
 const line=(rs,key,color,dash)=>'<path fill="none" stroke="'+color+'" stroke-width="2" '+(dash?'stroke-dasharray="5 4"':'')+' d="'+rs.map((r,i)=>(i?"V":"M"+x(r.start)+",")+y(r[key])+"H"+x(r.end)).join("")+'"/>';
 const grid=[0,8,16,24,32].map(m=>'<line x1="42" x2="779" y1="'+y(m)+'" y2="'+y(m)+'" stroke="#304446"/><text x="8" y="'+(y(m)+4)+'" fill="#a3bab4" font-size="11">'+m+'</text>').join("");
 const markers=[24,43,72,94].map(m=>'<line x1="'+x(m)+'" x2="'+x(m)+'" y1="20" y2="126" stroke="#52706c" stroke-dasharray="3 4"/>').join("");
 const active=own.rows.filter(r=>r.active.length).map(r=>'<rect x="'+x(r.start)+'" y="19" width="'+(x(r.end)-x(r.start))+'" height="108" fill="#49352d" opacity=".55"/>').join("");
 $("power").innerHTML=active+grid+markers+line(other.rows,"delivered","#849993",true)+line(own.rows,"requested","#f0b374",false)+line(own.rows,"delivered","#aef0ba",false)+'<line x1="'+x(t)+'" x2="'+x(t)+'" y1="14" y2="129" stroke="#edf5ed"/>';
}
function render(){
 const t=Number($("seek").value), c=DATA.cases[$("case").value], p=$("policy").value;
 const own=c[p], other=c[p==="fixed"?"adaptive":"fixed"];
 current=own.rows.find(r=>r.start<=t&&t<r.end);
 $("minute").textContent=String(t).padStart(2,"0");
 $("event").textContent=current.active.length?current.active.join(" / "):"No active constraints";
 const kpis=[["Requested",current.requested.toFixed(2)+" MW"],["Delivered",current.delivered.toFixed(2)+" MW"],
              ["Unserved · full run",own.summary.miss.toFixed(2)+" MWh"],["Other policy · unserved",other.summary.miss.toFixed(2)+" MWh"]];
 $("meter").innerHTML=kpis.map(([a,b])=>"<div><b>"+b+"</b><span>"+a+"</span></div>").join("");
 chart(own,other,t);detail();renderYard();
}
function select(j){selected=j;detail();renderYard();}
$("blocks").innerHTML=[...rows.map(b=>b.id),"Substation"].map((s,i)=>'<button type="button" data-asset="'+i+'">'+s+'</button>').join("");
$("blocks").addEventListener("click",e=>{const btn=e.target.closest("[data-asset]");if(btn)select(Number(btn.dataset.asset));});
["case","policy","seek"].forEach(id=>$(id).addEventListener("input",render));
$("jump").addEventListener("click",()=>{if($("case").value==="normal")$("case").value="feeder";$("seek").value=24;selected=2;render();});
$("left").addEventListener("click",()=>{camera.yaw-=.22;renderYard();});
$("right").addEventListener("click",()=>{camera.yaw+=.22;renderYard();});
$("reset").addEventListener("click",()=>{camera.yaw=-.53;camera.pitch=.60;renderYard();});
$("play").addEventListener("click",()=>{
 if(timer!==null){clearInterval(timer);timer=null;$("play").textContent="▶ Play";return;}
 if(Number($("seek").value)>=143)$("seek").value=0;
 $("play").textContent="Ⅱ Pause";
 timer=setInterval(()=>{
   $("seek").value=Number($("seek").value)+1;render();
   if(Number($("seek").value)>=143){clearInterval(timer);timer=null;$("play").textContent="▶ Play";}
 },110);
});
canvas.addEventListener("pointerdown",e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw:camera.yaw,pitch:camera.pitch,moved:false};});
canvas.addEventListener("pointermove",e=>{
 if(!drag)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.abs(dx)+Math.abs(dy)<4&&!drag.moved)return;
 drag.moved=true;camera.yaw=drag.yaw+dx*.009;camera.pitch=Math.max(.33,Math.min(1.10,drag.pitch+dy*.005));
 renderYard();
});
canvas.addEventListener("pointerup",e=>{
 if(drag&&!drag.moved){
   const rect=canvas.getBoundingClientRect(),a=hit(e.clientX-rect.left,e.clientY-rect.top);
   if(a!==null)select(a);
 }
 drag=null;
});
canvas.addEventListener("pointercancel",()=>{drag=null;});
window.addEventListener("resize",renderYard);
render();

