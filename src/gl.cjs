"use strict";
// Local procedural GLSL; no textures, requests, or external shader code.
const vertex="attribute vec2 position; void main(){gl_Position=vec4(position,0.,1.);}";
const fragment=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 resolution;
uniform vec2 center;
uniform float time;
uniform float zoom;
uniform float strength;
uniform vec3 orientation;
uniform float detail;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float g(float x){return exp(-x*x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){return .53*noise(p)+.27*noise(p*2.03+13.1)+.13*noise(p*4.11-7.7)+.07*noise(p*8.23+3.2);}
vec3 heat(float hot){return mix(mix(vec3(.57,.065,.025),vec3(1.,.30,.075),smoothstep(0.,.65,hot)),vec3(1.,.89,.67),smoothstep(.42,1.,hot));}
// A continuous, shearing turbulent field shared by direct and lensed disk images.
vec3 emission(float rad,float angle,float z,float boost){
 float a=angle-time*(.32+1.25*pow(.115/max(.085,rad),1.5));
 vec2 unit=vec2(cos(a),sin(a));
 vec2 f=unit*5.0+vec2(rad*76.,rad*36.);
 float large=fbm(f);
 float eddy=fbm(f*2.1+vec2(large*3.,z*25.));
 float filament=pow(.5+.5*sin(rad*570.+large*13.+eddy*6.),3.);
 float fine=pow(.5+.5*sin(rad*1150.+eddy*11.),4.);
 float fil=mix(filament,.65*filament+.35*fine,step(1.5,detail));
 float clouds=smoothstep(.18,.84,large*.65+eddy*.35);
 float inner=g((rad-.113)/.038);
 float fall=smoothstep(.085,.109,rad)*(1.-smoothstep(.175,.288,rad));
 float hot=clamp(.18+inner*.67+clouds*.18,0.,1.);
 float intensity=fall*(.25+clouds*1.55+fil*.92)*( .35+inner*2.8);
 return heat(hot)*intensity*boost;
}
void main(){
 float px=1./max(1.,min(resolution.x,resolution.y)*max(.45,zoom));
 vec2 p=(gl_FragCoord.xy-center)*px;
 float r=length(p),h=.077;
 float si=clamp(orientation.y,.079,1.),co=sqrt(max(0.,1.-si*si)),phase=orientation.z;
 vec2 bend=p*(1.+.0038/max(.0022,r*r));
 vec2 uv=bend*195.,f=fract(uv)-.5;
 float seed=hash(floor(uv)),star=step(.9955,seed)*exp(-22.*dot(f,f));
 vec2 du=bend*340.,df=fract(du)-.5;
 float dust=step(.992,hash(floor(du)))*exp(-36.*dot(df,df));
 float cloud=fbm(bend*5.+vec2(3.1,-1.9))*noise(bend*12.);
 vec3 col=vec3(.008,.014,.024)+vec3(.026,.036,.047)*cloud+vec3(.55,.70,.94)*star+vec3(.22,.30,.41)*dust;
 if(r<.48){
  float theta=atan(p.y,p.x),up=sin(theta);
  float shadow=smoothstep(h-px*.8,h+px*.8,r);
  col*=shadow;
  // Broad secondary images: warp the radial disk emission into curved bands.
  float edge=1.-smoothstep(.26,.94,si);
  float above=smoothstep(-.18,.62,up),below=smoothstep(-.18,.62,-up);
  float lift=mix(above,below,step(up,0.));
  float outer=h*(1.40+edge*(.88*above+.67*below));
  float inner=h*(1.02+.06*edge);
  float band=(r-inner)/max(.008,outer-inner);
  float lensRad=mix(.103,.278,clamp(band,0.,1.));
  float lensMask=smoothstep(-.015,.065,band)*(1.-smoothstep(.67,1.08,band))*lift*edge;
  if(lensMask>.002){
   vec3 lens=emission(lensRad,theta*1.25-phase,0.,1.);
   float arch=above*1.10+below*.56;
   float lHot=g((band-.22)/.20);
   col+=(lens*.75+heat(.94)*lHot*.60)*lensMask*arch*shadow;
  }
  // Finite-thickness disk: integrate multiple emissive layers through the same
  // perspective projection as the graph XZ plane. No image textures.
  float den=1.496*si-p.y*co;
  if(den>.0006&&abs(p.x)<.34&&abs(p.y)<.32){
   vec3 volume=vec3(0.);
   float n=detail<1.5?3.:detail<2.5?5.:7.;
   for(int i=0;i<7;i++){
    if(float(i)>=n)break;
    float t=(float(i)+.5)/n*2.-1.;
    float layer=t*.025;
    float z=(1.496*p.y+layer*(1.496*co+p.y*si))/den;
    float x=p.x*(1.496+z*co+layer*si)/1.496;
    float rad=length(vec2(x,z));
    if(rad>.084&&rad<.295){
     float a=atan(z,x)-phase;
     float density=g(t*1.65)*(.7+.3*noise(vec2(rad*95.,a*6.)));
     float boost=.81+.34*smoothstep(-1.,1.,-x/max(.001,rad));
     float nearSide=step(z,0.);
     float visible=max(shadow,nearSide);
     volume+=emission(rad,a,layer,boost)*density*visible;
    }
   }
   col+=volume/n*2.45*smoothstep(.10,.30,si);
  }
  // Near edge-on march through depth to avoid separated height slices.
  if(si<.30&&abs(p.x)<.33&&abs(p.y)<.14){
   vec3 gas=vec3(0.);
   float count=detail<1.5?12.:detail<2.5?18.:28.;
   float denom=max(.02,1.496*co+p.y*si);
   for(int j=0;j<28;j++){
    if(float(j)>=count)break;
    float z=((float(j)+.5)/count*2.-1.)*.30;
    float y=(1.496*z*si-p.y*(1.496+z*co))/denom;
    float x=p.x*(1.496+z*co+y*si)/1.496;
    float rad=length(vec2(x,z));
    if(rad>.084&&rad<.29&&abs(y)<.042){
     float a=atan(z,x)-phase;
     float density=g(y/(.010+.038*rad));
     float visible=max(shadow,step(z,0.));
     gas+=emission(rad,a,y,1.)*density*visible;
    }
   }
   col+=gas/count*6.2*(1.-smoothstep(.10,.30,si));
  }
  // Fine photon ring, faint outer image and restrained optical bloom.
  float photon=g((r-h*1.012)/max(.0009,px*.85));
  col+=heat(.99)*photon*(.65+.45*above)*shadow;
  float outerGlow=g((r-h*1.36)/.039)*(.15+.26*edge*lift);
  col+=vec3(.64,.17,.055)*outerGlow*strength*shadow;
  col+=vec3(.48,.16,.06)*g((r-.20)/.09)*.09*strength*shadow;
 }
 col=1.-exp(-col*.98);
 col=pow(max(col,vec3(0.)),vec3(.93));
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}
`;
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
  const u=Object.fromEntries(["resolution","center","time","zoom","strength","orientation","detail"].map(k=>[k,gl.getUniformLocation(program,k)]));
  return {draw(w,h,x,y,t,z,glow,disk,detail=1){
    if(gl.isContextLost())return false;
    gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    gl.uniform2f(u.resolution,w,h);gl.uniform2f(u.center,x,h-y);gl.uniform1f(u.time,t);gl.uniform1f(u.zoom,z);gl.uniform1f(u.strength,glow?1:.45);gl.uniform3f(u.orientation,disk.angle,disk.aspect,disk.phase);gl.uniform1f(u.detail,detail);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);return true;
  },dispose};
 }catch{dispose();return null;}
}
module.exports={createGL};
