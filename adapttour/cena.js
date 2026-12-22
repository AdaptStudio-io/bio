/* Cena: foto + palavra em pé na linha do horizonte. O que passa da linha está dentro d'água. */
const Cena=(()=>{
 const VS='attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
 const FS=`precision highp float;varying vec2 v;
 uniform vec2 R;uniform vec3 tom;uniform float t,hz,rise,tide,dir,vivo,cauda,topo;
 uniform sampler2D A,Am,B,Bm,T;uniform vec4 ra,rb;
 vec2 onda(vec2 p){float u=log(max(p.y-hz,0.)+10.);
  float a=sin(u*12.+t*1.25+p.x*.017)+.36*sin(u*20.-t*1.8+p.x*.036+1.7)+.45*sin(u*7.+t*.8-p.x*.021);
  float b=sin(u*16.-t*1.1+p.x*.041)+.6*sin(u*9.+t*1.5-p.x*.028);
  return vec2(a,b*.55);}
 vec3 cena(sampler2D P,sampler2D M,vec4 r,vec2 p){
  vec2 q=(p-r.xy)/r.zw,c=clamp(q,.001,.999);
  float d=max(p.y-hz,0.);vec2 w=onda(p);
  float agua=texture2D(M,vec2(c.x*.25,(1.+c.y*.25)/1.25)).r;
  float k=agua*(.35+min(d*.014,2.1));
  vec2 q2=clamp(q+w*k/r.zw,.001,.999);
  vec3 f=texture2D(P,q2).rgb;
  f+=agua*vivo*smoothstep(1.25,2.,w.x)*.09;
  f*=mix(1.-topo,1.,smoothstep(0.,hz*.8,p.y));
  float s=texture2D(M,vec2(c.x,min(c.y,.998)/1.25)).r;
  float seco=texture2D(T,(p-vec2(0.,rise))/R).r*step(p.y,hz);
  float e=min(1.+d*.05,5.5);
  vec2 pm=p+vec2(w.x*e,w.y*e*.5)-vec2(0.,rise);
  float mol=texture2D(T,pm/R).r*step(hz,p.y);
  float fundo=clamp(d/cauda,0.,1.);
  vec3 lt=mix(tom,f*1.12+vec3(.1,.2,.2),.12+.5*fundo);
  float yr=hz-d*1.7;
  float refl=yr>0.?texture2D(T,(vec2(p.x+w.x*(1.5+d*.09),yr+w.y*3.)-vec2(0.,rise))/R).r*exp(-d*.022)*.3*step(hz,p.y):0.;
  vec3 o=mix(f,tom,refl*agua);
  o=mix(o,lt,mol*mix(.94,.7,fundo));
  o=mix(o,tom,seco);
  o-=(mol*exp(-abs(d-1.)*1.1))*.22;
  return mix(o,texture2D(P,c).rgb,s);}
 void main(){vec2 p=v*R;vec3 c;
  if(dir==0.){c=cena(A,Am,ra,p);}
  else{
   float e=tide+9.*sin(p.x*.018+t*2.1)+5.*sin(p.x*.041-t*2.7)+2.*sin(p.x*.093+t*3.7);
   float dd=p.y-e,baixo=smoothstep(-.7,.7,dd),g=baixo*exp(-max(dd,0.)/95.);
   vec2 q=p+g*13.*vec2(sin(dd*.09-t*3.+p.x*.02),cos(dd*.07+t*2.4+p.x*.03));
   bool novo=dir>0.?dd>0.:dd<=0.;
   c=novo?cena(B,Bm,rb,q):cena(A,Am,ra,q);
   vec3 mar=mix(vec3(.42,.80,.82),vec3(.10,.46,.53),clamp(dd/190.,0.,1.));
   c=mix(c,mar,g*.9);
   c+=vec3(1.)*exp(-abs(dd-1.)/1.5)*.75+baixo*.16*exp(-max(dd,0.)/9.);}
  gl_FragColor=vec4(c,1.);}`;
 const calmo=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const carrega=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
 const suave=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2, sai=x=>1-Math.pow(1-x,4);
 return class{
  /* o: {fotos:[{n,hz,z,x}],letra:{d,w,cap,desc},linha:(W,H)=>px,largura:(W)=>px,intro:'sobe'|'rola',troca:ms,aoTrocar} */
  constructor(cv,o){this.cv=cv;this.o=o;this.i=0;this.tide=0;this.dir=0;this.rise=1;this.tx={};this.morto=false;
   cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.gl=null});
   cv.addEventListener('webglcontextrestored',()=>{this.tx={};this.liga()});
   this.io=new IntersectionObserver(es=>{this.ve=es[es.length-1].isIntersecting;if(this.ve){this.liga();this.roda()}},{rootMargin:'20% 0px'});this.io.observe(cv);
   this.ro=new ResizeObserver(()=>this.mede());this.ro.observe(cv)}
  async liga(){if(this.gl||this.morto)return;
   const gl=this.gl=this.cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});if(!gl){this.plano();return}
   const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));return x};
   const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);gl.useProgram(p);
   const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
   const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
   this.u={};['R','t','hz','rise','tide','dir','vivo','cauda','topo','A','Am','B','Bm','T','ra','rb','tom'].forEach(k=>this.u[k]=gl.getUniformLocation(p,k));
   ['A','Am','B','Bm','T'].forEach((k,i)=>gl.uniform1i(this.u[k],i));
   this.W=0;this.mede();
   await this.pega(0);if(this.morto||!this.gl)return;
   this.pronto=true;this.cv.classList.add('on');this.t0=performance.now();this.prox=this.t0+(this.o.troca||0)+1800;this.roda();
   if(this.o.fotos.length>1)this.pega(1)}
  /* sem WebGL: foto parada com o letreiro por cima */
  plano(){if(this.fixo)return;const o=this.o,f=o.fotos[0],L=o.letra,p=this.cv.parentElement,W=p.clientWidth,H=p.clientHeight,hz=o.linha(W,H)+(o.base?o.base(W,H):0),lw=o.largura(W,H),s=lw/L.w;this.fixo=true;
   p.insertAdjacentHTML('afterbegin',`<img class="plano" src="c/${f.n}.webp?v=6" alt="" style="object-position:50% ${Math.round(f.hz*100)}%"><svg class="plano" viewBox="0 0 ${W} ${H}"><path fill="#FFF8EB" transform="translate(${(W-lw)/2} ${hz}) scale(${s})" d="${L.d}"/></svg>`);
   p.style.setProperty('--tl',hz-L.cap*s+'px');p.style.setProperty('--al',L.cap*s+'px');p.classList.add('chegou')}
  tex(src,u){const gl=this.gl,t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+7);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
   gl.texImage2D(gl.TEXTURE_2D,0,u?gl.LUMINANCE:gl.RGB,u?gl.LUMINANCE:gl.RGB,gl.UNSIGNED_BYTE,src);
   [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(([a,b])=>gl.texParameteri(gl.TEXTURE_2D,a,b));return t}
  async pega(i){const f=this.o.fotos[i];if(this.tx[f.n])return this.tx[f.n];
   const [a,m]=await Promise.all([carrega(`c/${f.n}.webp?v=6`),carrega(`c/${f.n}-m.webp?v=6`)]);if(!this.gl||this.morto)return;
   return this.tx[f.n]={a:this.tex(a),m:this.tex(m,1),r:a.naturalWidth/a.naturalHeight}}
  mede(){const W=this.cv.clientWidth,H=this.cv.clientHeight;if(!W||!H||!this.gl||(W===this.W&&H===this.H))return;
   this.W=W;this.H=H;const d=this.d=Math.min(devicePixelRatio||1,this.o.dpr||3);this.cv.width=Math.round(W*d);this.cv.height=Math.round(H*d);
   const L=this.o.letra;this.hz=Math.round(this.o.linha(W,H));const base=this.hz+Math.round(this.o.base?this.o.base(W,H):0);this.lw=this.o.largura(W,H);this.s=this.lw/L.w;this.alt=L.cap*this.s;this.sobe=this.alt*1.18+this.hz-base;this.cv.parentElement.style.setProperty('--tl',base-this.alt+'px');this.cv.parentElement.style.setProperty('--al',this.alt+'px');
   const c=document.createElement('canvas');c.width=this.cv.width;c.height=this.cv.height;const x=c.getContext('2d');
   x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.setTransform(d*this.s,0,0,d*this.s,d*(W-this.lw)/2,d*base);x.fill(new Path2D(L.d));
   if(this.tT)this.gl.deleteTexture(this.tT);this.tT=this.tex(c,1);this.pinta()}
  ret(i){const f=this.o.fotos[i],r=this.tx[f.n].r,W=this.W,H=this.H,hz=this.hz;
   const pw=Math.max(W*(f.z||1),hz/f.hz*r,(H-hz)/(1-f.hz)*r),ph=pw/r;
   return[Math.max(W-pw,Math.min(0,W/2-(f.x??.5)*pw)),hz-f.hz*ph,pw,ph]}
  pinta(ms=performance.now()){const gl=this.gl,o=this.o;if(!gl||!this.W)return;const A=this.tx[o.fotos[this.i].n];if(!A)return;
   const T=(ms-(this.t0||ms))/1000,u=this.u;
   gl.viewport(0,0,this.cv.width,this.cv.height);
   const lig=(n,t)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t)};
   lig(0,A.a);lig(1,A.m);gl.uniform4fv(u.ra,this.ret(this.i));
   const B=this.dir?this.tx[o.fotos[this.j].n]:A;lig(2,B.a);lig(3,B.m);gl.uniform4fv(u.rb,this.ret(this.dir?this.j:this.i));lig(4,this.tT);
   gl.uniform2f(u.R,this.W,this.H);gl.uniform3f(u.tom,1,.973,.922);gl.uniform1f(u.t,calmo?2:T);gl.uniform1f(u.hz,this.hz);gl.uniform1f(u.rise,this.rise*(this.sobe));
   gl.uniform1f(u.tide,this.tide);gl.uniform1f(u.dir,this.dir);gl.uniform1f(u.vivo,1);gl.uniform1f(u.cauda,Math.max(40,o.letra.desc*this.s));gl.uniform1f(u.topo,o.topo??.2);
   gl.drawArrays(gl.TRIANGLES,0,3)}
  passo(ms){const o=this.o,q=ms-this.t0;
   if(calmo){this.rise=0;this.cv.parentElement.classList.add('chegou')}
   else if(o.intro==='rola'){const b=this.cv.getBoundingClientRect(),v=innerHeight,k=Math.max(0,Math.min(1,(v*.98-(b.top+this.hz))/(v*.42)));this.alvo=1-sai(k);this.rise+=(this.alvo-this.rise)*.16;if(Math.abs(this.alvo-this.rise)<.0005)this.rise=this.alvo;const pe=this.cv.parentElement;if(this.rise<.02)pe.classList.add('chegou');else if(this.rise>.6)pe.classList.remove('chegou')}
   else if(o.intro==='mare')this.rise=.36-.34*Math.cos(q/1000*.55);
   else this.rise=1-sai(Math.min(1,Math.max(0,(q-250)/2600)));
   if(o.fotos.length>1&&!calmo){
    if(!this.dir&&ms>this.prox){const j=(this.i+1)%o.fotos.length;if(this.tx[o.fotos[j].n]){this.j=j;this.sen=-(this.sen||-1);this.dir=this.sen;this.ini=ms;o.aoTrocar&&o.aoTrocar(j,this.dir);this.pega((j+1)%o.fotos.length)}}
    if(this.dir){const k=Math.min(1,(ms-this.ini)/2700),e=suave(k),de=this.H+40,at=-170;this.tide=this.dir>0?de+(at-de)*e:at+(de-at)*e;
     if(k===1){this.i=this.j;this.dir=0;this.prox=ms+o.troca}}}}
  roda(){if(this.raf||this.morto)return;const f=ms=>{this.raf=0;if(this.morto||!this.ve||!this.gl)return;if(this.pronto){this.folego(ms);this.passo(ms);this.pinta(ms);if(calmo)return}this.raf=requestAnimationFrame(f)};this.raf=requestAnimationFrame(f)}
  /* aparelho lento: desenha com menos pixels em vez de travar */
  folego(ms){const d=ms-(this.ant||ms);this.ant=ms;if(d<=0||d>250||this.leve||window.CENA_FIXA||ms-this.t0<2500||this.dir)return;this.n=(this.n||0)+1;this.som=(this.som||0)+d;
   if(this.n===60){this.lento=this.som/60>42?(this.lento||0)+1:0;this.n=this.som=0;
    if(this.lento===2){this.lento=0;const p=this.d;this.o.dpr=p>2.2?2.2:1.8;this.leve=p<=2.2;this.W=0;this.mede()}}}
  fim(){this.morto=true;cancelAnimationFrame(this.raf);this.io.disconnect();this.ro.disconnect();const g=this.gl;g&&g.getExtension('WEBGL_lose_context')?.loseContext();this.gl=null}
 }})();
