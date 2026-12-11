// Closed, revolved profiles keep the foot, glaze, rim and hollow interior continuous.
function makeCupRenderer(canvas) {
  const gl = canvas.getContext('webgl', {alpha:true,antialias:true,premultipliedAlpha:false});
  const ctx = gl ? null : canvas.getContext('2d');
  canvas.dataset.backend=gl?"WebGL":"software";
  const tau = 2*Math.PI;
  let milkArt=null, pourPose=null;
  let angle = -.33, design, fill=0, foam=false, pouring=false, milkStream=false, station=null, quality='High', staticKey='', shell=null, volumes=[], geometry, rasterBase=null, buffer, program, frame=0, height, radius;
  const defaults = {Stoneware:[.13,.49],Porcelain:[.03,.72],Enamel:[.015,.87]};
  const clamp = (x,a,b)=>Math.max(a,Math.min(x,b));
  const norm = v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  if(gl){
    const vs='attribute vec3 p,n;attribute vec4 m;uniform vec4 camera;uniform vec2 origin,tilt;varying vec3 N,P,local;varying vec4 M;void main(){float c=cos(camera.x),s=sin(camera.x);mat3 rot=mat3(c,0.,-s,0.,1.,0.,s,0.,c);P=rot*p;N=rot*n;local=p;M=m;float depth=P.z*tilt.x+P.y*tilt.y;float persp=1./(1.-depth*camera.w);gl_Position=vec4(P.x*camera.y*persp+origin.x,(P.y*tilt.x-P.z*tilt.y)*camera.z*persp+origin.y,-depth*.14,1.);}';
    const fs=`precision highp float;varying vec3 N,P,local;varying vec4 M;uniform vec3 tint;uniform vec2 glaze,tilt;uniform sampler2D reflectionMap;
    float h(vec3 p){p=fract(p*.3183099+vec3(.11,.27,.42));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    void main(){vec3 n=normalize(N),eye=normalize(vec3(0.,tilt.y,tilt.x)-P*.055),r=reflect(-eye,n);
      float t=M.x,ao=M.y,g=glaze.y;vec3 base=tint;
      if(t>.5&&t<1.5){base=mix(vec3(.83,.825,.78),tint,.10);g=.56;}
      if(t>1.5&&t<2.5){base=vec3(.62,.43,.29);g=.03;}
      if(t>2.5&&t<3.5){base=mix(tint,vec3(.72,.68,.54),.17);}
      if(t>3.5&&t<4.5){base=vec3(.36,.195,.095);g=.78;}
      if(t>4.5){base=mix(vec3(.066,.071,.080),tint,.09);g=.83;}
      float speck=h(floor(local*210.));float fleck=smoothstep(.954,.992,speck);
      float rings=sin(local.y*130.)*.018;float grit=(h(floor(local*460.))-.5)*.10;
      base*=1.+(rings+grit-fleck*.24)*glaze.x*5.;
      if(glaze.x>.10&&t<3.5){
        vec3 cell=local*14.,a=floor(cell),u=fract(cell);u=u*u*(3.-2.*u);
        float low=mix(mix(h(a),h(a+vec3(1.,0.,0.)),u.x),mix(h(a+vec3(0.,1.,0.)),h(a+vec3(1.,1.,0.)),u.x),u.y);
        a.z+=1.;
        float high=mix(mix(h(a),h(a+vec3(1.,0.,0.)),u.x),mix(h(a+vec3(0.,1.,0.)),h(a+vec3(1.,1.,0.)),u.x),u.y);
        float cloud=mix(low,high,u.z);
        base*=.956+.089*cloud;g*=.87+.24*cloud;
      }
      if(t>3.5&&t<4.5){
        base=mix(vec3(.20,.105,.054),vec3(.70,.46,.245),M.w);
        base=mix(base,mix(vec3(.68,.51,.34),vec3(.92,.85,.72),M.w),M.z);
        g=mix(.72,.28,M.w);
      }
      vec3 key=normalize(vec3(-.67,.9,.7));float d=max(dot(n,key),0.);
      float hemi=n.y*.5+.5;vec3 col=base*(vec3(.34,.30,.255)+vec3(.72,.67,.56)*d+.17*hemi)*ao;
      float f=pow(1.-max(dot(n,eye),0.),3.5);
      float pane=exp(-pow(abs((r.x+.52)*3.7),4.)-pow(abs((r.y-.38)*1.9),4.));
      float mullion=1.-.62*exp(-pow(abs((r.x+.50)*48.),2.));
      float edge=exp(-pow(abs((r.x-.77)*8.),2.)-pow(abs((r.y-.35)*2.5),2.));
      col+=vec3(1.,.88,.69)*(pane*mullion*.47+edge*.35)*(g+.11)*(.4+f)*ao;
      vec2 uv=vec2(.5+atan(r.z,r.x)/6.283185,.5-asin(clamp(r.y,-1.,1.))/3.14159);
      vec3 reflection=texture2D(reflectionMap,uv).rgb;
      col+=reflection*(.07+.38*g)*(.32+.68*f)*ao;
      float shelf=exp(-pow(abs((r.y+.19)*7.),2.))*(.65+.35*cos(r.x*5.));
      col+=vec3(.32,.205,.102)*shelf*(g+.06)*ao;
      col+=vec3(.27,.22,.16)*f*(g+.12);gl_FragColor=vec4(col,1.);}`;
    function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
    program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(const [name,num,offset] of [['p',3,0],['n',3,12],['m',4,24]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,num,gl.FLOAT,false,40,offset)}
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  }
  // A shared interior light probe keeps ceramic highlights consistent across both backends.
  let probePixels=null,probeWidth=0,probeHeight=0;
  const probeTexture=gl?gl.createTexture():null;
  if(gl){
    gl.bindTexture(gl.TEXTURE_2D,probeTexture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0]));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  }
  const probe=new Image();
  probe.onload=()=>{
    if(gl){gl.bindTexture(gl.TEXTURE_2D,probeTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,probe)}
    else{
      const sample=document.createElement('canvas');probeWidth=sample.width=probe.width;probeHeight=sample.height=probe.height;
      const pixels=sample.getContext('2d');pixels.drawImage(probe,0,0);
      try{probePixels=pixels.getImageData(0,0,probeWidth,probeHeight).data}catch{}
    }
    schedule();
  };
  probe.src=asset('glaze-reflection');
  function rebuild(){
    if(!design)return;
    const sizes={Espresso:[.72,.85],Cappuccino:[.94,1.12],Mug:[.84,1.48],Tumbler:[.79,1.52]};
    const factor=Math.cbrt(design.size/({Espresso:80,Cappuccino:220,Mug:320,Tumbler:300}[design.type]));
    [radius,height]=sizes[design.type].map(x=>x*factor);
    const vertices=[], seg=gl?160:120, base=.098;
    function surface(cols,rows,at,normalAt){
      const grid=[];
      for(let j=0;j<=rows;j++){let row=[];for(let i=0;i<=cols;i++){
        const u=i/cols,v=j/rows, a=at(u,v),d=.00015;
        if(normalAt){row.push([...a.slice(0,3),...normalAt(u,v),...a.slice(3,6),a[6]??0]);continue}
        const b=at(u+d,v),c=at(u-d,v),e=at(u,Math.min(1,v+d)),f=at(u,Math.max(0,v-d));
        const normal=norm(cross(e.slice(0,3).map((x,k)=>x-f[k]),b.slice(0,3).map((x,k)=>x-c[k])));
        row.push([...a.slice(0,3),...normal,...a.slice(3,6),a[6]??0]);}grid.push(row)}
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i],d=grid[j+1][i+1];vertices.push(...a,...c,...b,...b,...c,...d)}
    }
    function bodyRad(v){
      if(design.shape==='Round')return radius*(.48+.53*Math.sin(Math.pow(v,.70)*1.68));
      if(design.shape==='Straight')return radius*(.76+.20*(1-Math.exp(-v*13))+.038*v);
      return radius*(.51+.49*Math.sin(Math.pow(v,.87)*1.48));
    }
    function flute(theta,v){return design.material==='Stoneware'?.003*(Math.cos(theta*13+v*.5)+.42*Math.cos(theta*7-v*3))*Math.sin(Math.PI*v)**.7:0}
    function ring(r,y,theta,mat,oc=1,milk=0){return [r*Math.cos(theta),y,r*Math.sin(theta),mat,oc,milk]}
    const key=[design.type,design.shape,design.material,design.size].join('/');
    if(key!==staticKey){
    // Saucer profile travels from the underside to the turned lip, then down to the well.
    const sr=Math.max(1.26,radius*1.47);
    function lathe(points,mat){
      // Hermite tangents make the foot, rolled edge and well one smooth glazed profile.
      for(let j=1;j<points.length;j++){
        const a=points[j-1],b=points[j],prev=points[Math.max(0,j-2)],next=points[Math.min(points.length-1,j+1)];
        surface(seg,3,(u,v)=>{
          const q=v*v,c=q*v;
          function coordinate(i){
            const limit=Math.abs(b[i]-a[i])*1.8;
            const m=clamp((b[i]-prev[i])*.5,-limit,limit),n=clamp((next[i]-a[i])*.5,-limit,limit);
            return (2*c-3*q+1)*a[i]+(c-2*q+v)*m+(-2*c+3*q)*b[i]+(c-q)*n;
          }
          return ring(coordinate(0)*sr,coordinate(1),tau*u,mat,a[2]+(b[2]-a[2])*v);
        });
      }
    }
    lathe([[.006,.032,.68],[.51,.031,.7],[.83,.058,.83],[.98,.13,.9],[1,.158,1],[.999,.17,1],[.983,.181,1],[.95,.177,1],[.79,.121,.96],[.61,.093,.88],[.52,.085,.78],[.44,.098,.67],[.01,.098,.62]],3);
    surface(seg,3,(u,v)=>ring(bodyRad(0)*(.97+.03*v),base+v*.057,u*tau,design.material==='Stoneware'?2:0,.70+v*.12));
    surface(seg,gl?40:32,(u,v)=>{let a=u*tau;return ring(bodyRad(v)+flute(a,v),base+.055+v*height,a,0,.80+.2*Math.min(1,v*3))});
    const top=base+.055+height,lip=design.material==='Enamel'?.019:.038;
    surface(seg,9,(u,v)=>{let a=v*Math.PI;return ring(bodyRad(1)-lip+lip*Math.cos(a),top+lip*Math.sin(a),u*tau,design.material==='Enamel'?5:v<.45?0:1)});
    // Rolled enamel folds over the lip, leaving a narrow dark band outside the vessel.
    if(design.material==='Enamel'){
      surface(seg,5,(u,v)=>{const a=u*tau,q=1-v*.017;return ring(bodyRad(q)+.0025,base+.055+height*q,a,5,.94)});
    }
    surface(seg,gl?30:22,(u,v)=>{const q=1-v;return ring(Math.max(.005,bodyRad(q)-lip*2)*Math.min(1,q*9+.01),base+.155+q*(height-.1),u*tau,1,.47+.53*Math.sqrt(q))});
    if(design.type!=='Tumbler'){
      surface(gl?64:44,gl?22:18,(u,v)=>{
        const a=u*Math.PI,mid=base+.055+height*.55;
        const center=bodyRad(.55+.345*Math.cos(a))-.10,reach=radius*.61,hh=height*.345;
        const t=(design.material==='Enamel'?.062:.087)*factor*(1+.46*Math.abs(Math.cos(a))**6);
        const dx=Math.cos(a)*reach,dy=-Math.sin(a)*hh,ln=Math.hypot(dx,dy);
        const x=center+reach*Math.sin(a)+(-dy/ln)*t*Math.cos(v*tau),y=mid+hh*Math.cos(a)+(dx/ln)*t*Math.cos(v*tau);
        // Invert tube winding to orient the normal outwards.
        return [x,y,t*1.31*Math.sin(v*tau),0,.88+.12*Math.sin(a),0];
      });
    }
    // Integrate the inner bowl in slices so a tapered cup fills faster near the foot.
    volumes=[0];
    for(let i=1;i<=96;i++){
      const q=(i-.5)/96;
      const inner=Math.max(.005,bodyRad(q)-lip*2)*Math.min(1,q*9+.01);
      volumes.push(volumes[i-1]+inner*inner);
    }
    const total=volumes[96];volumes=volumes.map(v=>v/total);
    shell=new Float32Array(vertices);vertices.length=0;staticKey=key;
    }
    const top=base+.055+height,lip=design.material==='Enamel'?.019:.038;
    const frac=clamp(fill,0,1);
    const slice=Math.max(1,volumes.findIndex(v=>v>=frac));
    const q=.012+.953*(slice-1+(frac-volumes[slice-1])/(volumes[slice]-volumes[slice-1]))/96;
    const rr=(bodyRad(q)-lip*2)*Math.min(1,q*9+.01);
    const liquidY=base+.155+q*(height-.1);
    const spoutY=station?(station.origin[1]-station.spout[1])*station.scale/(.91*.79):height+1;
    const travel=milkArt?Math.max(0,spoutY-Math.max(top+.09,liquidY+.16))*milkArt.lower:0;
    const offset=milkArt?rr*milkArt.side:0;
    pourPose={travel,x:offset,angle};
    if(fill>.001){

      // Crema catches along the meniscus and breaks into uneven patches through the centre.
      surface(seg,16,(u,v)=>{
        const r=1-v*.999,a=u*tau,x=r*Math.cos(a),z=r*Math.sin(a);
        const drift=Math.sin(3.1*x+1.7*Math.sin(2.7*z));
        const streak=Math.sin(8*z+4*drift+1.4*Math.sin(5*x-2*z));
        const edge=Math.pow(r,9);
        const coverage=clamp((foam?.71:.33)+.19*drift+.13*streak+.34*edge,0,1);
        const pattern=milkArt?sampleFoam(milkArt,x,z):0;
        const milk=milkArt?Math.min(1,milkArt.mix+pattern*(1-milkArt.mix)):Number(foam);
        return [...ring(rr*r,liquidY+.014*edge,a,4,.88+.12*v,milk),coverage+(1-coverage)*pattern];
      },(u,v)=>{
        const slope=-.126*Math.pow(1-v*.999,8)/Math.max(.01,rr);
        return norm([slope*Math.cos(tau*u),1,slope*Math.sin(tau*u)]);
      });
    }
    if(pouring){
      const bottom=base+.155+q*(height-.1);
      const upper=station===stationLayout.Espresso?(groupheadLayout.cup[1]-groupheadLayout.spout[1])/(groupheadLayout.zoom*.91):station?(station.origin[1]-station.spout[1])*station.scale/(.91*.79):height+1;
      surface(16,1,(u,v)=>{const r=.014+.013*v;return [offset*Math.cos(angle)+r*Math.cos(tau*u),bottom+(upper-travel-bottom)*v,offset*Math.sin(angle)+r*Math.sin(tau*u),4,.96,milkStream?1:0,milkStream?.91:.17]});
    }
    geometry=new Float32Array(shell.length+vertices.length);geometry.set(shell);geometry.set(vertices,shell.length);
    if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW)}
    schedule();
  }
  function draw(){
    frame=0;if(!geometry)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const pixelLimit=gl?Infinity:Math.sqrt(1700000/(w*h));
    const dpi=Math.min(devicePixelRatio||1,quality==='Low'?1:quality==='Balanced'?1.15:gl?1.7:1.3,pixelLimit);
    if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi)){canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi)}
    const inspect=inspecting&&page==='brew'&&phase==='done';
    const vertical=inspect?.50:.91,depthAxis=inspect?.866:.415;
    const {zoom,cx:ox,cy:oy}=projection(w,h,station);
    const sx=zoom*2/w, sy=zoom*2/h;
    const perspective=station?0:.055;
    const rgb=design.hex.match(/\w\w/g).map(x=>parseInt(x,16)/255);
    if(gl){gl.uniform2f(gl.getUniformLocation(program,'tilt'),vertical,depthAxis);gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(gl.getUniformLocation(program,'camera'),angle,sx,sy,perspective);gl.uniform2f(gl.getUniformLocation(program,'origin'),ox/w*2-1,1-oy/h*2);gl.uniform3fv(gl.getUniformLocation(program,'tint'),rgb);
      gl.uniform2f(gl.getUniformLocation(program,'glaze'),defaults[design.material][0],design.finish==='Gloss'?.85:defaults[design.material][1]*.65);gl.drawArrays(gl.TRIANGLES,0,geometry.length/10);return}
    // Barycentric interpolation and a depth buffer keep the glaze smooth in software mode.
    const W=canvas.width,H=canvas.height;
    // Only liquid changes during a stationary pour. Reuse the opaque cup's colour
    // and depth so the stream still disappears behind the near side of the rim.
    const cacheKey=[W,H,zoom,ox,oy,perspective,vertical,angle,staticKey,design.hex,design.finish,probeWidth].join('/');
    const reuse=rasterBase?.key===cacheKey;
    const image=ctx.createImageData(W,H),pixels=image.data,depths=new Float32Array(W*H);
    if(reuse){pixels.set(rasterBase.pixels);depths.set(rasterBase.depths)}
    else depths.fill(-Infinity);
    const cos=Math.cos(angle),sin=Math.sin(angle),g=geometry,screenScale=zoom*dpi;
    const clay=design.material==='Stoneware',gloss=design.finish==='Gloss'?.85:defaults[design.material][1]*.65;
    const palette=[rgb,[.83,.825,.78],[.60,.42,.28],rgb.map((v,i)=>v*.76+[.72,.68,.54][i]*.24),[.44,.247,.111],[.074,.081,.09]];
    const points=new Float32Array(24);
    function rememberShell(){
      rasterBase={key:cacheKey,pixels:pixels.slice(),depths:depths.slice()};
    }
    for(let k=reuse?shell.length:0;k<g.length;k+=30){
      if(!reuse&&k===shell.length)rememberShell();
      for(let j=0;j<3;j++){
        const i=k+j*10,l=j*8,x=cos*g[i]+sin*g[i+2],z=-sin*g[i]+cos*g[i+2],y=g[i+1];
        const nx=cos*g[i+3]+sin*g[i+5],ny=g[i+4],nz=-sin*g[i+3]+cos*g[i+5],depth=z*vertical+y*depthAxis,p=1/(1-depth*perspective);
        points[l]=ox*dpi+x*screenScale*p;points[l+1]=oy*dpi-(y*vertical-z*depthAxis)*screenScale*p;points[l+2]=depth;
        const type=Math.round(g[i+6]),ao=g[i+7],coverage=g[i+9];
        let color=palette[type];
        if(type===4){
          const milk=g[i+8],dark=[.20,.105,.054],crema=[.70,.46,.245],tan=[.68,.51,.34],cream=[.92,.85,.72];
          color=dark.map((v,k)=>(v+(crema[k]-v)*coverage)*(1-milk)+(tan[k]+(cream[k]-tan[k])*coverage)*milk);
        }
        const shine=type===2?.08:type===1?.64:type===4?.72-.44*coverage:type===5?.83:gloss;
        const light=Math.max(0,-.50*nx+.67*ny+.54*nz),facing=ny*depthAxis+nz*vertical,rx=2*facing*nx,ry=2*facing*ny-depthAxis;
        const pane=Math.exp(-(((rx+.54)/.35)**4)-(((ry-.35)/.62)**4))*(1-.68*Math.exp(-(((rx+.54)/.025)**2)));
        const strip=Math.exp(-(((rx-.83)/.12)**2)-(((ry-.22)/.64)**4));
        const fresnel=(1-clamp(facing,0,1))**3;
        const highlight=((.53*pane+.38*strip)*(.47+fresnel)*shine+fresnel*.115)*ao;
        const rz=2*facing*nz-vertical;
        const pu=Math.min(probeWidth-1,Math.floor((.5+Math.atan2(rz,rx)/tau)*probeWidth));
        const pv=Math.min(probeHeight-1,Math.floor((.5-Math.asin(clamp(ry,-1,1))/Math.PI)*probeHeight));
        const probeIndex=4*(pv*probeWidth+Math.max(0,pu));
        const reflected=(.07+.38*shine)*(.32+.68*fresnel)*ao;
        for(let ch=0;ch<3;ch++)points[l+3+ch]=(probePixels?probePixels[probeIndex+ch]*reflected:0)+255*(color[ch]*(.34+.16*(ny*.5+.5)+light*[.84,.77,.66][ch])*ao+highlight*[1,.93,.79][ch]);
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
          const grain=clay?(noise>.973?-.105:.021*(noise-.5)+.008*Math.sin(v*200)):0;
          const px=index*4;
          for(let ch=0;ch<3;ch++)pixels[px+ch]=(A*points[3+ch]+B*points[11+ch]+C*points[19+ch])*(1+grain);
          pixels[px+3]=255;
        }
      }
    }
    if(!reuse&&shell.length===g.length)rememberShell();
    ctx.putImageData(image,0,0);
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
  let start=null;canvas.onpointerdown=e=>{start={x:e.clientX,y:e.clientY,a:angle};canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(start){angle=start.a+(e.clientX-start.x)*.014;schedule()}};
  canvas.onpointerup=canvas.onpointercancel=()=>{start=null};canvas.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();angle+=(e.key==='ArrowRight'?1:-1)*.17;schedule()}};
  new ResizeObserver(schedule).observe(canvas);
  return {redraw:schedule,getPourPose:()=>({...pourPose,angle}),update(d,amount=0,milk=false,running=false,scene=null,preset='High',milkFlow=false,art=null){milkArt=art;milkStream=milkFlow;station=scene;quality=preset;design=d;fill=amount;foam=milk;pouring=running;rebuild()},rotate(){angle+=Math.PI/4;schedule()}};
}
