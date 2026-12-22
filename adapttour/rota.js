/* Rota do passeio: costa vista de cima, com o veículo andando conforme a página rola.
   Coordenadas numa tela de 390 de largura. pt: pontos por onde passa; pr: [x, y, lado do nome, desce quanto]. */
const MAPAS={
 lancha:{h:700,rotas:[{v:'lancha',cor:'#FFF8EB',tam:34,
  saida:{x:326,y:128,l:'d',dy:-14},
  pt:[[326,128],[270,178],[222,244],[200,316],[258,378],[312,452],[300,522],[212,566],[128,592],[76,606],[60,640]],
  pr:[[200,316,'b',0],[312,452,'d',26],[128,592,'e',43]]}]},
 buggy:{h:760,rotas:[{v:'buggy',cor:'#17434D',tam:34,
  saida:{x:226,y:128,l:'e',dy:-6},
  pt:[[226,128],[190,172],[168,226],[180,290],[290,362],[290,432],[176,500],[172,566],[288,640],[312,684],[304,722]],
  pr:[[168,226,'e',0],[290,362,'d',37],[176,500,'e',37],[288,640,'d',37]]}]},
 combo:{h:640,rotas:[
  {v:'lancha',cor:'#FFF8EB',tam:27,saida:{x:182,y:88,l:'d',dy:0},pt:[[182,88],[128,130],[96,194],[146,250],[168,330],[160,392],[108,440],[52,478],[28,512],[34,560]],pr:[[96,194,'b',0],[168,330,'d',20],[52,478,'e',32]]},
  {v:'buggy',cor:'#17434D',tam:27,saida:{x:296,y:92,l:'e',dy:0},pt:[[296,92],[264,132],[252,180],[262,234],[344,298],[346,354],[250,414],[250,468],[344,530],[354,562],[344,596]],pr:[[252,180,'e',0],[344,298,'d',29],[250,414,'e',29],[344,530,'d',29]]}]}
};
const VEIC={lancha:{src:'c/lancha-topo.webp?v=4',w:240,h:526,cx:120,cy:150,e:.35},buggy:{src:'c/buggy-topo.webp?v=4',w:160,h:228,cx:80,cy:112,e:.35}};

/* nomes[i]: textos das paradas da rota i. Devolve o HTML da seção. */
function trajetoHTML(k,nomes,extra=''){
 const M=MAPAS[k],pc=(v,t)=>(v/t*100).toFixed(3)+'%';
 return `<div class="rota r-${k}" data-rota="${k}" style="aspect-ratio:390/${M.h}"><img class="mapa" src="c/rota-${k}.webp?v=4" alt="" width="1170" height="${M.h*3}" loading="lazy">
  <svg viewBox="0 0 390 ${M.h}" aria-hidden="true">${M.rotas.map(r=>`<g style="--c:${r.cor}"><path class="falta-ir"/><path class="ja a"/><path class="ja b"/></g>`).join('')}</svg>
  ${M.rotas.map((r,i)=>`${r.saida?`<p class="saida ${r.saida.l}" style="--d:${r.saida.dy/3.9}cqw;--x:${pc(r.saida.x,390)};--y:${pc(r.saida.y,M.h)};--c:${r.cor}"><i class="pino on"></i><span><small>Saída</small>${k==='combo'?'':nomes[i].saida}</span></p>`:''}
  <ol class="nomes" style="--c:${r.cor};--t:${r.tam/3.9}cqw">${r.pr.map(([x,y,l,d],j)=>`<li class="${l}" style="--d:${(d/3.9).toFixed(2)}cqw;--x:${pc(x,390)};--y:${pc(y,M.h)}"><i class="pino"></i><span>${nomes[i].paradas[j]}</span></li>`).join('')}</ol>`).join('')}
  <svg viewBox="0 0 390 ${M.h}" aria-hidden="true">${M.rotas.map(r=>{const v=VEIC[r.v],e=v.e*(k==='combo'?.8:1);return `<image class="veic" href="${v.src}" width="${v.w}" height="${v.h}" data-v="translate(${-v.cx*e} ${-v.cy*e}) scale(${e})"/>`}).join('')}</svg>${extra}
  <span class="pilula ilus">Mapa ilustrativo</span></div>`;
}

/* Liga o movimento. Devolve a função que desliga. */
function ligaTrajeto(el){
 const M=MAPAS[el.dataset.rota],gs=[...el.querySelectorAll('g')],vs=[...el.querySelectorAll('.veic')],ols=[...el.querySelectorAll('.nomes')];
 const parado=matchMedia('(prefers-reduced-motion:reduce)').matches||window.CENA_FIXA;
 const R=M.rotas.map((r,i)=>{
  // curva suave pelos pontos (Catmull-Rom), amostrada a cada 1/22 de trecho
  const P=[],n=r.pt.length,q=j=>r.pt[Math.max(0,Math.min(n-1,j))];
  for(let j=0;j<n-1;j++)for(let s=0;s<22;s++){const t=s/22,a=q(j-1),b=q(j),c=q(j+1),d=q(j+2);
   P.push([0,1].map(z=>.5*(2*b[z]+(c[z]-a[z])*t+(2*a[z]-5*b[z]+4*c[z]-d[z])*t*t+(3*b[z]-a[z]-3*c[z]+d[z])*t*t*t)))}
  P.push(r.pt[n-1]);
  const L=[0];for(let j=1;j<P.length;j++)L.push(L[j-1]+Math.hypot(P[j][0]-P[j-1][0],P[j][1]-P[j-1][1]));
  // em que ponto da curva fica cada parada
  const marca=r.pr.map(([x,y])=>{let m=0,k=1e9;P.forEach((p,j)=>{const d=Math.hypot(p[0]-x,p[1]-y);if(d<k){k=d;m=j}});return L[m]});
  // altura -> distância percorrida: o veículo acompanha a rolagem
  let top=-1e9;const alt=P.map(p=>top=Math.max(top,p[1]));
  return{r,P,L,marca,alt,fim:L[L.length-1],g:gs[i].children,v:vs[i],li:[...ols[i].children]};
 });
 const f=v=>v.toFixed(1),linha=a=>'M'+a.map(p=>f(p[0])+' '+f(p[1])).join('L');
 const desenha=(o,s)=>{
  const{P,L,g,v,r}=o;s=Math.max(0,Math.min(o.fim,s));
  let i=1;while(i<L.length-1&&L[i]<s)i++;
  const t=(s-L[i-1])/(L[i]-L[i-1]||1),x=P[i-1][0]+(P[i][0]-P[i-1][0])*t,y=P[i-1][1]+(P[i][1]-P[i-1][1])*t,ja=P.slice(0,i).concat([[x,y]]);
  g[0].setAttribute('d',linha([[x,y]].concat(P.slice(i))));
  if(r.v==='buggy'){ // marcas de pneu na areia
   const lado=k=>linha(ja.map((p,j)=>{const a=P[Math.max(0,j-1)],b=P[Math.min(P.length-1,j+1)],h=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[p[0]-(b[1]-a[1])/h*k,p[1]+(b[0]-a[0])/h*k]}));
   const w=el.dataset.rota==='combo'?12:14.8;g[1].setAttribute('d',lado(w));g[2].setAttribute('d',lado(-w));
  }else g[1].setAttribute('d',linha(ja));
  // direção: média de um trecho à frente e atrás, para virar sem tranco
  const pt=z=>{z=Math.max(0,Math.min(o.fim,z));let k=1;while(k<L.length-1&&L[k]<z)k++;const u=(z-L[k-1])/(L[k]-L[k-1]||1);return[P[k-1][0]+(P[k][0]-P[k-1][0])*u,P[k-1][1]+(P[k][1]-P[k-1][1])*u]};
  const a=pt(s-9),b=pt(s+13),ang=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI+90;
  v.setAttribute('transform',`translate(${f(x)} ${f(y)}) rotate(${f(ang)}) ${v.dataset.v}`);
  o.li.forEach((e,j)=>e.classList.toggle('on',s>=o.marca[j]-6));
 };
 if(parado){R.forEach(o=>desenha(o,o.fim));return()=>{}}
 el.classList.add('anda');
 let q=0,perto=false,s=R.map(()=>0);
 const alvo=o=>{const b=el.getBoundingClientRect(),e=b.width/390,y=(innerHeight*.58-b.top)/e;let i=0;while(i<o.alt.length-1&&o.alt[i+1]<y)i++;if(y<=o.alt[0])return 0;if(i>=o.alt.length-1)return o.fim;const d=o.alt[i+1]-o.alt[i]||1;return o.L[i]+(o.L[i+1]-o.L[i])*Math.min(1,(y-o.alt[i])/d)};
 const passo=()=>{q=0;let vivo=false;R.forEach((o,i)=>{const d=alvo(o)-s[i];if(Math.abs(d)>.15){s[i]+=d*.12;vivo=true;desenha(o,s[i])}});if(vivo&&perto)q=requestAnimationFrame(passo)};
 const pede=()=>{if(!q&&perto)q=requestAnimationFrame(passo)};
 const io=new IntersectionObserver(es=>{perto=es[es.length-1].isIntersecting;pede()},{rootMargin:'25% 0px'});
 R.forEach(o=>desenha(o,0));io.observe(el);addEventListener('scroll',pede,{passive:true});addEventListener('resize',pede);
 return()=>{io.disconnect();cancelAnimationFrame(q);perto=false;removeEventListener('scroll',pede);removeEventListener('resize',pede)};
}
