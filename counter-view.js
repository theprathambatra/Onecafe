// Reproject the worktop with camera-space depths sampled from its Cycles scene.
function createCounterView(){
  const canvas=document.createElement('canvas');
  canvas.className='counter-layer depth-surface';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false});
  if(!gl)return null;
  const program=gl.createProgram();
  function attach(type,source){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))return false;
    gl.attachShader(program,s);return true;
  }
  if(!attach(gl.VERTEX_SHADER,'attribute vec3 point;uniform float travel;varying vec2 uv;void main(){uv=point.xy;float dx=travel*(point.z-.54);gl_Position=vec4(point.x*2.-1.+dx,1.-2.*point.y,0.,1.);}')||
     !attach(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D plate;varying vec2 uv;void main(){gl_FragColor=texture2D(plate,uv);}'))return null;
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);
  const z=atob(counterDepth),points=[],triangles=[];
  for(let y=0;y<65;y++)for(let x=0;x<101;x++){
    const i=y*101+x;points.push(x/100,y/64,z.charCodeAt(i)/255);
    if(y<64&&x<100)triangles.push(i,i+1,i+101,i+101,i+1,i+102);
  }
  const vertices=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);
  const indices=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(triangles),gl.STATIC_DRAW);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  const travel=gl.getUniformLocation(program,'travel');
  let sequence=0,ready=false;
  function draw(){
    if(!ready||!canvas.isConnected)return;
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(travel,(pan-.5)*.09);gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0);
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;canvas.hidden=true});
  return {draw,attach(root,image){
    const current=++sequence;ready=false;canvas.hidden=true;root.append(canvas);
    const finish=()=>{
      if(current!==sequence||gl.isContextLost())return;
      canvas.width=quality==='High'?1440:960;canvas.height=Math.round(canvas.width/1.6);
      gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      ready=true;canvas.hidden=false;draw();
    };
    if(image.complete&&image.naturalWidth)finish();else image.addEventListener('load',finish,{once:true});
  }};
}
