// Closed, revolved profiles keep the foot, glaze, rim and hollow interior continuous.
function makeCupRenderer(canvas) {
  const gl = canvas.getContext('webgl', {alpha:true,antialias:true,premultipliedAlpha:false});
  const ctx = gl ? null : canvas.getContext('2d');
  const tau = 2*Math.PI;
  let angle = -.33, design, fill=0, foam=false, pouring=false, geometry, buffer, program, frame=0, height, radius;
  const defaults = {Stoneware:[.13,.24],Porcelain:[.03,.6],Enamel:[.015,.87]};
  const clamp = (x,a,b)=>Math.max(a,Math.min(x,b));
  const norm = v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  if(gl){
    const vs='attribute vec3 p,n;attribute vec4 m;uniform vec4 camera;varying vec3 N,P,local;varying vec4 M;void main(){float c=cos(camera.x),s=sin(camera.x);mat3 rot=mat3(c,0.,-s,0.,1.,0.,s,0.,c);P=rot*p;N=rot*n;local=p;M=m;float depth=P.z*.91+P.y*.415;float persp=1./(1.-depth*.055);gl_Position=vec4((P.x-.07)*camera.y*persp,(P.y*.91-P.z*.415-.65)*camera.z*persp-.055,-depth*.14,1.);}';
    const fs=`precision highp float;varying vec3 N,P,local;varying vec4 M;uniform vec3 tint;uniform vec2 glaze;
    float h(vec3 p){p=fract(p*.3183099+vec3(.11,.27,.42));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    void main(){vec3 n=normalize(N),eye=normalize(vec3(0.,.415,.91)-P*.055),r=reflect(-eye,n);
      float t=M.x,ao=M.y,g=glaze.y;vec3 base=tint;
      if(t>.5&&t<1.5){base=mix(vec3(.90,.865,.75),tint,.12);g=.56;}
      if(t>1.5&&t<2.5){base=vec3(.62,.43,.29);g=.03;}
      if(t>2.5&&t<3.5){base=mix(tint,vec3(.72,.68,.54),.17);}
      if(t>3.5){base=vec3(.36,.195,.095);g=.78;}
      float speck=h(floor(local*210.));float fleck=smoothstep(.954,.992,speck);
      float rings=sin(local.y*130.)*.013;float grit=(h(floor(local*460.))-.5)*.10;
      base*=1.+(rings+grit-fleck*.36)*glaze.x*5.;
      if(t>3.5){float swirl=sin(length(local.xz)*42.+sin(atan(local.z,local.x)*4.)*1.45);base+=vec3(.08,.043,.013)*swirl;if(M.z>.5){base=mix(vec3(.77,.64,.46),vec3(.91,.83,.67),.5+.5*swirl);}}
      vec3 key=normalize(vec3(-.67,.9,.7));float d=max(dot(n,key),0.);
      float hemi=n.y*.5+.5;vec3 col=base*(vec3(.34,.30,.255)+vec3(.72,.67,.56)*d+.17*hemi)*ao;
      float f=pow(1.-max(dot(n,eye),0.),3.5);
      float pane=exp(-pow((r.x+.52)*3.7,4.)-pow((r.y-.38)*1.9,4.));
      float mullion=1.-.62*exp(-pow((r.x+.50)*48.,2.));
      float edge=exp(-pow((r.x-.77)*8.,2.)-pow((r.y-.35)*2.5,2.));
      col+=vec3(1.,.88,.69)*(pane*mullion*.47+edge*.35)*(g+.11)*(.4+f)*ao;
      col+=vec3(.27,.22,.16)*f*(g+.12);gl_FragColor=vec4(col,1.);}`;
    function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
    program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(const [name,num,offset] of [['p',3,0],['n',3,12],['m',4,24]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,num,gl.FLOAT,false,40,offset)}
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  }
  function rebuild(){
    if(!design)return;
    const sizes={Espresso:[.72,.85],Cappuccino:[.94,1.12],Mug:[.84,1.48],Tumbler:[.79,1.52]};
    const factor=Math.cbrt(design.size/({Espresso:80,Cappuccino:220,Mug:320,Tumbler:300}[design.type]));
    [radius,height]=sizes[design.type].map(x=>x*factor);
    const vertices=[], seg=gl?160:120, base=.098;
    function surface(cols,rows,at){
      const grid=[];
      for(let j=0;j<=rows;j++){let row=[];for(let i=0;i<=cols;i++){
        const u=i/cols,v=j/rows, a=at(u,v),d=.00015, b=at(u+d,v),c=at(u-d,v),e=at(u,Math.min(1,v+d)),f=at(u,Math.max(0,v-d));
        const normal=norm(cross(e.slice(0,3).map((x,k)=>x-f[k]),b.slice(0,3).map((x,k)=>x-c[k])));
        row.push([...a.slice(0,3),...normal,...a.slice(3),0]);}grid.push(row)}
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i],d=grid[j+1][i+1];vertices.push(...a,...c,...b,...b,...c,...d)}
    }
    function bodyRad(v){
      if(design.shape==='Round')return radius*(.48+.53*Math.sin(Math.pow(v,.70)*1.68));
      if(design.shape==='Straight')return radius*(.79+.21*Math.min(1,v*8)-.027*v);
      return radius*(.51+.49*Math.sin(Math.pow(v,.87)*1.48));
    }
    function flute(theta,v){return design.material==='Stoneware'?.0085*(.5+.5*Math.cos(theta*40))*Math.sin(Math.PI*v)**.7:0}
    function ring(r,y,theta,mat,oc=1,milk=0){return [r*Math.cos(theta),y,r*Math.sin(theta),mat,oc,milk]}
    // Saucer profile travels from the underside to the turned lip, then down to the well.
    const sr=Math.max(1.26,radius*1.47);
    function lathe(points,mat){for(let j=1;j<points.length;j++)surface(seg,1,(u,v)=>{let a=points[j-1],b=points[j];return ring((a[0]+(b[0]-a[0])*v)*sr,a[1]+(b[1]-a[1])*v,tau*u,mat,a[2]+(b[2]-a[2])*v)})}
    lathe([[.006,.032,.68],[.51,.031,.7],[.83,.058,.83],[.98,.13,.9],[1,.158,1],[.999,.17,1],[.983,.181,1],[.95,.177,1],[.79,.121,.96],[.61,.093,.88],[.52,.085,.78],[.44,.098,.67],[.01,.098,.62]],3);
    surface(seg,3,(u,v)=>ring(bodyRad(0)*(.97+.03*v),base+v*.057,u*tau,2,.70+v*.12));
    surface(seg,gl?40:32,(u,v)=>{let a=u*tau;return ring(bodyRad(v)+flute(a,v),base+.055+v*height,a,0,.80+.2*Math.min(1,v*3))});
    const top=base+.055+height,lip=design.material==='Enamel'?.019:.038;
    surface(seg,9,(u,v)=>{let a=v*Math.PI;return ring(bodyRad(1)-lip+lip*Math.cos(a),top+lip*Math.sin(a),u*tau,v<.45?0:1)});
    surface(seg,gl?30:22,(u,v)=>{const q=1-v;return ring(Math.max(.005,bodyRad(q)-lip*2)*Math.min(1,q*9+.01),base+.155+q*(height-.1),u*tau,1,.47+.53*Math.sqrt(q))});
    if(design.type!=='Tumbler'){
      surface(gl?64:44,gl?22:18,(u,v)=>{
        const a=u*Math.PI,mid=base+.055+height*.55;
        const center=bodyRad(.55+.345*Math.cos(a))-.02,reach=radius*.59,hh=height*.345,t=.085*Math.min(1.2,factor);
        const dx=Math.cos(a)*reach,dy=-Math.sin(a)*hh,ln=Math.hypot(dx,dy);
        const x=center+reach*Math.sin(a)+(-dy/ln)*t*Math.cos(v*tau),y=mid+hh*Math.cos(a)+(dx/ln)*t*Math.cos(v*tau);
        // Invert tube winding to orient the normal outwards.
        return [x,y,t*1.25*Math.sin(v*tau),0,.88+.12*Math.sin(a),0];
      });
    }
    if(fill>.001){
      const q=.045+.925*clamp(fill,0,1),rr=(bodyRad(q)-lip*2)*Math.min(1,q*9+.01);
      surface(seg,5,(u,v)=>ring(rr*(1-v*.999),base+.155+q*(height-.1)+.012*(1-v)**5,u*tau,4,.85+.15*v,foam?1:0));
    }
    if(pouring){
      const bottom=base+.155+(.045+.925*clamp(fill,0,1))*(height-.1);
      surface(15,1,(u,v)=>{const r=.018+.012*v;return [r*Math.cos(tau*u)-.08,bottom+(4.1-bottom)*v,r*Math.sin(tau*u),4,.96,foam?1:0]});
    }
    geometry=new Float32Array(vertices);
    if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW)}
    schedule();
  }
  function draw(){
    frame=0;if(!geometry)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const dpi=Math.min(devicePixelRatio||1,gl?1.7:1.3);
    if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi)){canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi)}
    const zoom=Math.min(h*.302,w*.225), sx=zoom*2/w, sy=zoom*2/h;
    const rgb=design.hex.match(/\w\w/g).map(x=>parseInt(x,16)/255);
    if(gl){gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(gl.getUniformLocation(program,'camera'),angle,sx,sy,0);gl.uniform3fv(gl.getUniformLocation(program,'tint'),rgb);
      gl.uniform2fv(gl.getUniformLocation(program,'glaze'),defaults[design.material]);gl.drawArrays(gl.TRIANGLES,0,geometry.length/10);return}
    // Barycentric interpolation and a depth buffer keep the glaze smooth in software mode.
    const W=canvas.width,H=canvas.height,image=ctx.createImageData(W,H),pixels=image.data;
    const depths=new Float32Array(W*H);depths.fill(-Infinity);
    const cos=Math.cos(angle),sin=Math.sin(angle),g=geometry,screenScale=zoom*dpi;
    const clay=design.material==='Stoneware',gloss=defaults[design.material][1];
    const palette=[rgb,[.90,.86,.74],[.60,.42,.28],rgb.map((v,i)=>v*.76+[.72,.68,.54][i]*.24),foam?[.86,.76,.58]:[.44,.247,.111]];
    const points=new Float32Array(24);
    for(let k=0;k<g.length;k+=30){
      for(let j=0;j<3;j++){
        const i=k+j*10,l=j*8,x=cos*g[i]+sin*g[i+2],z=-sin*g[i]+cos*g[i+2],y=g[i+1];
        const nx=cos*g[i+3]+sin*g[i+5],ny=g[i+4],nz=-sin*g[i+3]+cos*g[i+5],depth=z*.91+y*.415,p=1/(1-depth*.055);
        points[l]=W*.5+(x-.07)*screenScale*p;points[l+1]=H*.5275-(y*.91-z*.415-.65)*screenScale*p;points[l+2]=depth;
        const type=Math.round(g[i+6]),ao=g[i+7],color=palette[type],shine=type===2?.08:type===1?.64:type===4?.72:gloss;
        const light=Math.max(0,-.50*nx+.67*ny+.54*nz),facing=ny*.415+nz*.91,rx=2*facing*nx,ry=2*facing*ny-.415;
        const pane=Math.exp(-(((rx+.54)/.35)**4)-(((ry-.35)/.62)**4))*(1-.68*Math.exp(-(((rx+.54)/.025)**2)));
        const strip=Math.exp(-(((rx-.83)/.12)**2)-(((ry-.22)/.64)**4));
        const fresnel=(1-clamp(facing,0,1))**3;
        const highlight=((.53*pane+.38*strip)*(.47+fresnel)*shine+fresnel*.115)*ao;
        for(let ch=0;ch<3;ch++)points[l+3+ch]=255*(color[ch]*(.34+.16*(ny*.5+.5)+light*[.84,.77,.66][ch])*ao+highlight*[1,.93,.79][ch]);
        points[l+6]=g[i];points[l+7]=g[i+1];
      }
      const ax=points[0],ay=points[1],bx=points[8],by=points[9],cx=points[16],cy=points[17];
      const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<.001)continue;
      const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));
      const dxA=(by-cy)/den,dxB=(cy-ay)/den;
      for(let y=y0;y<=y1;y++){
        const py=y+.5;let A=((by-cy)*(x0+.5-cx)+(cx-bx)*(py-cy))/den,B=((cy-ay)*(x0+.5-cx)+(ax-cx)*(py-cy))/den;
        for(let x=x0;x<=x1;x++,A+=dxA,B+=dxB){
          const C=1-A-B;if(A<-.0001||B<-.0001||C<-.0001)continue;
          const index=y*W+x,d=A*points[2]+B*points[10]+C*points[18];if(d<depths[index])continue;depths[index]=d;
          const u=A*points[6]+B*points[14]+C*points[22],v=A*points[7]+B*points[15]+C*points[23];
          const hash=Math.imul((u*420)|0,1597334677)^Math.imul((v*420)|0,3812015801),noise=((hash^(hash>>>15))&255)/255;
          const grain=clay?(noise>.974?-.21:.038*(noise-.5)+.008*Math.sin(v*200)):0;
          const px=index*4;
          for(let ch=0;ch<3;ch++)pixels[px+ch]=(A*points[3+ch]+B*points[11+ch]+C*points[19+ch])*(1+grain);
          pixels[px+3]=255;
        }
      }
    }
    ctx.putImageData(image,0,0);
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
  let start=null;canvas.onpointerdown=e=>{start={x:e.clientX,y:e.clientY,a:angle};canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(start){angle=start.a+(e.clientX-start.x)*.014;schedule()}};
  canvas.onpointerup=canvas.onpointercancel=()=>{start=null};canvas.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();angle+=(e.key==='ArrowRight'?1:-1)*.17;schedule()}};
  new ResizeObserver(schedule).observe(canvas);
  return {update(d,amount=0,milk=false,running=false){design=d;fill=amount;foam=milk;pouring=running;rebuild()},rotate(){angle+=Math.PI/4;schedule()}};
}
