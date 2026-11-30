"use strict";
// Local procedural GLSL; no textures, requests, or external shader code.
const vertex="attribute vec2 position; void main(){gl_Position=vec4(position,0.,1.);}";
const fragment=`
precision mediump float;
uniform vec2 resolution;
uniform vec2 center;
uniform float time;
uniform float zoom;
uniform float strength;
uniform vec3 orientation;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
void main(){
 vec2 p=(gl_FragCoord.xy-center)/max(1.,min(resolution.x,resolution.y));
 p/=max(.5,zoom);
 float r=length(p),h=.077;
 vec2 bend=p*(1.+.003/max(.001,r*r));
 vec2 uv=bend*vec2(180.,180.);
 float stars=step(.997,hash(floor(uv)))*(1.-smoothstep(.04,.29,length(fract(uv)-.5)));
 vec2 tiny=bend*vec2(290.,290.);float dust=step(.993,hash(floor(tiny)+4.))*(1.-smoothstep(.02,.22,length(fract(tiny)-.5)));
 float cloud=noise(bend*7.+vec2(2.3,-1.2))*noise(bend*13.);
 vec3 col=vec3(.022,.032,.066)+vec3(.045,.026,.10)*cloud+vec3(.65,.77,1.)*stars+vec3(.28,.34,.50)*dust;
 float a=orientation.x; vec2 q=vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);
 float flatten=max(.075,orientation.y);
 float er=length(vec2(q.x,q.y/flatten));
 float ang=atan(q.y/flatten,q.x)-orientation.z;
 float bands=sin(er*260.+noise(vec2(ang*5.,er*70.-time))*5.-time*2.)*.5+.5;
 float disk=smoothstep(.085,.101,er)*(1.-smoothstep(.16,.28,er))*(.45+.55*bands);
 float hot=exp(-abs(er-.126)*65.);
 float photon=exp(-abs(r-h)*165.);
 float halo=exp(-abs(r-h)*23.)*.12;
 vec3 ember=vec3(1.,.32,.075),gold=vec3(1.,.77,.40);
 col+=strength*(ember*disk*.88+gold*hot*disk*1.25+ember*halo+gold*photon*.75);
 if(r<h*.91)col=vec3(.003,.004,.009);
 if(q.y<0.&&er>.09&&er<.23)col+=strength*ember*disk*.22;
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;
function createGL(canvas){
 const gl=canvas.getContext("webgl",{alpha:false,antialias:false,preserveDrawingBuffer:false});
 if(!gl)return null;
 let program=null,buffer=null,shaders=[];
 const dispose=()=>{if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);for(const s of shaders)gl.deleteShader(s);buffer=null;program=null;shaders=[];};
 try{
  function compile(type,code){const s=gl.createShader(type);if(!s)throw Error("Shader unavailable");shaders.push(s);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error("Shader compile failed");return s;}
  program=gl.createProgram();if(!program)throw Error("Program unavailable");
  gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("Shader link failed");
  buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const attr=gl.getAttribLocation(program,"position");
  const u=Object.fromEntries(["resolution","center","time","zoom","strength","orientation"].map(k=>[k,gl.getUniformLocation(program,k)]));
  return {draw(w,h,x,y,t,z,glow,disk){
    if(gl.isContextLost())return false;
    gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    gl.uniform2f(u.resolution,w,h);gl.uniform2f(u.center,x,h-y);gl.uniform1f(u.time,t);gl.uniform1f(u.zoom,z);gl.uniform1f(u.strength,glow?1:.45);gl.uniform3f(u.orientation,disk.angle,disk.aspect,disk.phase);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);return true;
  },dispose};
 }catch{dispose();return null;}
}
module.exports={createGL};
