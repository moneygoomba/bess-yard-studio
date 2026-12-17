"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const read=f=>fs.readFileSync(path.join(__dirname,f),"utf8");
function studio(){
 const fields={}, buttons=[], frames=[];
 const context={fillRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},
   stroke(){},fill(){},setTransform(){},setLineDash(){},fillText(){},
   measureText:s=>({width:s.length*7}),createLinearGradient:()=>({addColorStop(){}})};
 function get(id){
   return fields[id]??={clientWidth:900,clientHeight:500,
      events:{},addEventListener(e,fn){this.events[e]=fn;},
      setPointerCapture(){},getContext(){return context;},getBoundingClientRect(){return {left:0,top:0};}};
 }
 get("case").value="feeder";get("policy").value="adaptive";get("seek").value=24;
 vm.runInNewContext(read("scenario.js")+"\n"+read("studio.js"),{
  document:{getElementById:get,querySelectorAll:()=>buttons},
  window:{devicePixelRatio:1,addEventListener(_,fn){frames.push(fn);}},
  setInterval:()=>5,clearInterval(){}});
 return {f:fields,frames};
}
test("feeder outage changes dispatch and block selection shows zero MW",()=>{
 const {f}=studio();
 assert.match(f.status.textContent,/UNAVAILABLE/);
 assert.match(f.meter.innerHTML,/24.00 MW/);
 f.policy.value="fixed";f.policy.events.input();
 assert.match(f.meter.innerHTML,/21.00 MW/);
 assert.match(f.power.innerHTML,/<path /);
 f.blocks.events.click({target:{closest:()=>({dataset:{asset:"8"}})}});
 assert.equal(f["asset-title"].textContent,"Collector substation");
});
test("compound scenario exposes derated block and exact interval",()=>{
 const {f}=studio();
 f.case.value="compound";f.seek.value=43;f.case.events.input();
 f.blocks.events.click({target:{closest:()=>({dataset:{asset:"5"}})}});
 assert.equal(f.status.textContent,"THERMALLY DERATED");
 assert.match(f.details.innerHTML,/1.40 MW/);
 assert.match(f.event.textContent,/thermal derate/);
});
test("camera updates and reset do not change the current replay",()=>{
 const {f}=studio();
 f.yard.events.pointerdown({clientX:200,clientY:200,pointerId:1});
 f.yard.events.pointermove({clientX:260,clientY:230});
 f.yard.events.pointerup({clientX:260,clientY:230});
 f.left.events.click();f.right.events.click();f.reset.events.click();
 assert.equal(f.minute.textContent,"24");
 f.case.value="normal";f.case.events.input();
 f.jump.events.click();
 assert.equal(f.case.value,"feeder");
 assert.match(f.status.textContent,/UNAVAILABLE/);
});

