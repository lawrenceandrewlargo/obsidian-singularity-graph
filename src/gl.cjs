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
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gauss(float x){return exp(-x*x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){return .53*noise(p)+.27*noise(p*2.03+13.1)+.13*noise(p*4.11-7.7)+.07*noise(p*8.23+3.2);}
vec3 plasma(float radius,float angle,float t,float boost){
 float shear=t*(.22+1.7*pow(.12/max(.09,radius),1.5));
 float a=angle-shear;
 vec2 circular=vec2(cos(a),sin(a));
 vec2 flow=circular*4.3+vec2(radius*130.,radius*49.);
 float turbulence=fbm(flow+vec2(0.,radius*24.));
 float filament=sin(radius*720.+turbulence*12.+sin(a*3.+radius*35.)*2.2);
 float fine=sin(radius*1420.+fbm(flow*1.8)*9.);
 float structure=.38+.36*pow(.5+.5*filament,2.)+.26*pow(.5+.5*fine,3.);
 float patch=.38+.75*fbm(circular*4.2+vec2(radius*56.,radius*17.));
 float inner=gauss((radius-.112)/.036);
 float rim=smoothstep(.091,.108,radius)*(1.-smoothstep(.19,.285,radius));
 float hot=clamp(inner*(.55+.55*turbulence),0.,1.);
 vec3 color=mix(vec3(.81,.075,.012),vec3(1.,.49,.10),hot);
 color=mix(color,vec3(1.,.88,.66),pow(hot,3.)*.85);
 return color*rim*structure*patch*boost*(1.5+2.9*inner);
}
void main(){
 float px=1./max(1.,min(resolution.x,resolution.y)*max(.45,zoom));
 vec2 p=(gl_FragCoord.xy-center)*px;
 float r=length(p),h=.077;
 float pitchAspect=clamp(orientation.y,.079,1.);
 float cp=sqrt(max(0.,1.-pitchAspect*pitchAspect));
 float phase=orientation.z;
 // Background lensing approximation: deflect distant light around the shadow.
 vec2 bend=p*(1.+.0038/max(.0022,r*r));
 vec2 uv=bend*vec2(190.,190.);
 float seed=hash(floor(uv));
 float star=step(.996,seed)*exp(-22.*dot(fract(uv)-.5,fract(uv)-.5));
 vec2 dustUV=bend*340.;
 float dust=step(.992,hash(floor(dustUV)))*exp(-36.*dot(fract(dustUV)-.5,fract(dustUV)-.5));
 float cloud=fbm(bend*7.+vec2(3.1,-1.9))*noise(bend*13.);
 vec3 col=vec3(.008,.013,.031)+vec3(.018,.021,.042)*cloud+vec3(.42,.57,.89)*star+vec3(.22,.29,.43)*dust;
 if(r<.47){
  // Invert the same perspective projection used by the graph's world XZ plane.
  float denom=.44*3.4*pitchAspect-p.y*cp;
  float valid=step(.0001,denom);
  float z=3.4*p.y/max(.0001,denom);
  float x=p.x/.44*(3.4+z*cp)/3.4;
  vec2 plane=.44*vec2(x,z);
  float er=length(plane);
  float a=atan(plane.y,plane.x)-phase;
  float doppler=.72+.64*smoothstep(-1.,1.,-plane.x/max(.001,er));
  float shadow=smoothstep(h-px*1.4,h+px*1.4,r);
  col*=shadow;
  // Hot direct disk, fine turbulent plasma and smooth inner/outer falloff.
  if(valid>.5&&er>.084&&er<.30){
   vec3 emission=plasma(er,a,time,doppler);
   float nearSide=step(z,0.);
   float foreground=nearSide*smoothstep(h*.72,h*.97,r);
   col+=emission*max(shadow,foreground)*mix(.75,1.,strength);
  }
  // Secondary lensed image arcs: bright upper arch and subtler lower image.
  float theta=atan(p.y,p.x);
  float edgeView=1.-smoothstep(.4,.96,pitchAspect);
  float upper=smoothstep(-.15,.52,sin(theta));
  float lower=smoothstep(-.15,.7,-sin(theta));
  float arcR=h*(1.12+.54*edgeView*upper);
  float arcWidth=.004+.008*edgeView;
  float delta=r-arcR;
  vec2 arcUV=vec2(cos(theta-phase*.13),sin(theta-phase*.13))*9.;
  float arcNoise=fbm(arcUV+vec2(delta*410.,time*.18));
  float strands=.35+.65*pow(.5+.5*sin(delta*1750.+arcNoise*8.),2.);
  float lensed=gauss(delta/arcWidth)*upper*edgeView;
  float arcCore=gauss((delta+.0015)/max(.0016,arcWidth*.31))*upper*edgeView;
  float under=gauss((r-h*1.16)/(.0035+.004*edgeView))*lower*edgeView*.23;
  col+=(vec3(1.,.23,.035)*(lensed*strands+under)*(.65+.55*arcNoise)+vec3(1.,.76,.39)*arcCore*(.6+.65*arcNoise))*strength*shadow;
  col+=vec3(1.,.78,.47)*gauss((r-h*(1.025+.035*edgeView))/max(.0015,px*1.1))*(.34+.46*upper)*shadow;
  float bloom=gauss((r-h)/.030)*.11+gauss((r-.16)/.085)*.045;
  col+=vec3(.97,.29,.052)*bloom*strength*shadow;
 }
 // Filmic exposure prevents the hottest filaments from clipping to flat white.
 col=1.-exp(-col*1.35);
 col=pow(max(col,vec3(0.)),vec3(.92));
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
