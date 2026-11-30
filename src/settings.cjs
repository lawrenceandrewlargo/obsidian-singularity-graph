"use strict";
const DEFAULTS=Object.freeze({mode:"singularity",quality:"balanced",motion:true,speed:0.7,edges:true,allEdges:false,labels:true,glow:true});
const MODES=["singularity","galaxy","solar","constellation","neural","cyberspace"];
const QUALITY={low:{fps:24,dpr:1,nodes:450,edges:1000,stars:100},balanced:{fps:45,dpr:1.5,nodes:1200,edges:3500,stars:220},ultra:{fps:60,dpr:2,nodes:2200,edges:7000,stars:360},cinematic:{fps:30,dpr:2,nodes:2200,edges:7000,stars:360}};
function settings(raw){
 raw=raw&&typeof raw==="object"?raw:{};
 const value={...DEFAULTS};
 if(MODES.includes(raw.mode))value.mode=raw.mode;
 if(Object.hasOwn(QUALITY,raw.quality))value.quality=raw.quality;
 if(typeof raw.speed==="number"&&Number.isFinite(raw.speed))value.speed=Math.max(0,Math.min(2,raw.speed));
 for(const k of ["motion","edges","allEdges","labels","glow"])if(typeof raw[k]==="boolean")value[k]=raw[k];
 return value;
}
module.exports={DEFAULTS,MODES,QUALITY,settings};
