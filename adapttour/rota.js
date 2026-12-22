/* Rota do passeio: costa vista de cima, com o veículo andando conforme a página rola.
   A linha da praia e a posição das paradas seguem o mapa real (OpenStreetMap), giradas para o mar ficar à esquerda:
   em cima é sul, embaixo é norte. As distâncias foram ajustadas para caber na tela.
   Coordenadas numa tela de 390 de largura. pt: pontos por onde passa; pr: [x, y, lado do nome, desce quanto], na ordem do passeio;
   rola: [y, altura da tela em que começa, y, altura em que termina]; n: posição da bússola. */
const MAPAS={
 lancha:{h:740,rola:[385,.74,647,.5],n:[66,664],rotas:[{v:'lancha',cor:'#FFF8EB',tam:34,
  saida:{x:288,y:385,l:'e',dy:0,cor:'#17434D'},
  pt:[[288,385],[222,376],[138,346],[92,304],[80,258],[122,250],[178,268],[232,285],[226,336],[196,412],[172,500],[190,590],[262,646],[238,588],[230,528],[240,470],[262,424]],
  pr:[[80,258,'c',0],[232,285,'c',0],[262,646,'b',0]]}]},
 buggy:{h:816,rola:[290,.74,700,.5],n:[52,752],rotas:[{v:'buggy',cor:'#17434D',tam:34,
  saida:{x:250,y:290,l:'e',dy:-4},
  pt:[[250,290],[224,252],[200,214],[188,176],[181,156],[164,148],[146,156],[139,178],[140,232],[152,304],[196,364],[270,408],[290,446],[290,506],[176,570],[172,634],[288,702],[312,744],[304,780]],
  pr:[[188,176,'e',0],[290,446,'d',37],[176,570,'e',37],[288,702,'d',37]]}]},
 combo:{h:800,rola:[230,.74,696,.5],n:[48,730],rotas:[
  {v:'lancha',cor:'#FFF8EB',tam:25,saida:{x:196,y:330,l:'e',dy:0,cor:'#17434D'},pt:[[196,330],[150,334],[84,304],[48,246],[98,262],[152,270],[148,322],[126,378],[128,432],[174,466],[160,420],[160,384],[174,358]],pr:[[48,246,'c',0],[152,270,'c',0],[174,466,'b',0]]},
  {v:'buggy',cor:'#17434D',tam:25,saida:{x:314,y:226,l:'e',dy:0},pt:[[314,226],[290,192],[264,150],[258,132],[244,126],[230,132],[225,150],[232,210],[272,292],[324,380],[344,464],[346,520],[250,580],[250,634],[344,696],[354,728],[344,762]],pr:[[264,150,'e',0],[344,464,'d',29],[250,580,'e',29],[344,696,'d',29]]}]}
};
const VEIC={lancha:{src:'c/lancha-topo.webp?v=5',w:240,h:526,cx:120,cy:150,e:.35},buggy:{src:'c/buggy-topo.webp?v=5',w:160,h:228,cx:80,cy:112,e:.35}};

/* nomes[i]: textos das paradas da rota i. Devolve o HTML da seção. */
function trajetoHTML(k,nomes,extra=''){
 const M=MAPAS[k],pc=(v,t)=>(v/t*100).toFixed(3)+'%';
 return `<div class="rota r-${k}" data-rota="${k}" style="aspect-ratio:390/${M.h}"><img class="mapa" src="c/rota-${k}.webp?v=5" alt="" width="1170" height="${M.h*3}" loading="lazy">
  <svg viewBox="0 0 390 ${M.h}" aria-hidden="true">${M.rotas.map(r=>`<g style="--c:${r.cor}"><path class="falta-ir"/><path class="ja a"/><path class="ja b"/></g>`).join('')}</svg>
  ${M.rotas.map((r,i)=>`${r.saida?`<p class="saida ${r.saida.l}" style="--d:${r.saida.dy/3.9}cqw;--x:${pc(r.saida.x,390)};--y:${pc(r.saida.y,M.h)};--c:${r.saida.cor||r.cor}"><i class="pino ini on"></i><span><small>Saída</small>${k==='combo'?'':nomes[i].saida.replace(/^Rua da /,'Rua da<br>')}</span></p>`:''}
  <ol class="nomes" style="--c:${r.cor};--t:${r.tam/3.9}cqw">${r.pr.map(([x,y,l,d],j)=>`<li class="${l}" style="--d:${(d/3.9).toFixed(2)}cqw;--x:${pc(x,390)};--y:${pc(y,M.h)}"><i class="pino">${j+1}</i><span>${nomes[i].paradas[j]}</span></li>`).join('')}</ol>`).join('')}
  <svg viewBox="0 0 390 ${M.h}" aria-hidden="true">${M.rotas.map(r=>{const v=VEIC[r.v],e=v.e*(k==='combo'?.76:1);return `<image class="veic" href="${v.src}" width="${v.w}" height="${v.h}" data-v="translate(${-v.cx*e} ${-v.cy*e}) scale(${e})"/>`}).join('')}</svg>${extra}
  <span class="norte" style="--x:${pc(M.n[0],390)};--y:${pc(M.n[1],M.h)}" aria-hidden="true"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="28.5"/><path d="M30 8l7 22-7-4-7 4z" class="c"/><path d="M30 52l7-22-7 4-7-4z"/></svg><b>N</b></span>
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
  let de=0;const marca=r.pr.map(([x,y])=>{for(let j=de;j<P.length;j++)if(Math.hypot(P[j][0]-x,P[j][1]-y)<.6){de=j;break}return L[de]});
  return{r,P,L,marca,ini:(r.v==='lancha'?50:34)*(el.dataset.rota==='combo'?.76:1),fim:L[L.length-1],g:gs[i].children,v:vs[i],li:[...ols[i].children]};
 });
 const f=v=>v.toFixed(1),linha=a=>'M'+a.map(p=>f(p[0])+' '+f(p[1])).join('L');
 const desenha=(o,s)=>{
  const{P,L,g,v,r}=o;s=Math.max(o.ini,Math.min(o.fim,s));
  let i=1;while(i<L.length-1&&L[i]<s)i++;
  const t=(s-L[i-1])/(L[i]-L[i-1]||1),x=P[i-1][0]+(P[i][0]-P[i-1][0])*t,y=P[i-1][1]+(P[i][1]-P[i-1][1])*t,ja=P.slice(0,i).concat([[x,y]]);
  g[0].setAttribute('d',linha([[x,y]].concat(P.slice(i))));
  if(r.v==='buggy'){ // marcas de pneu na areia
   const lado=k=>linha(ja.map((p,j)=>{const a=P[Math.max(0,j-1)],b=P[Math.min(P.length-1,j+1)],h=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[p[0]-(b[1]-a[1])/h*k,p[1]+(b[0]-a[0])/h*k]}));
   const w=el.dataset.rota==='combo'?11.2:14.8;g[1].setAttribute('d',lado(w));g[2].setAttribute('d',lado(-w));
  }else g[1].setAttribute('d',linha(ja));
  // direção: média de um trecho à frente e atrás, para virar sem tranco
  const pt=z=>{z=Math.max(0,Math.min(o.fim,z));let k=1;while(k<L.length-1&&L[k]<z)k++;const u=(z-L[k-1])/(L[k]-L[k-1]||1);return[P[k-1][0]+(P[k][0]-P[k-1][0])*u,P[k-1][1]+(P[k][1]-P[k-1][1])*u]};
  const a=pt(s-9),b=pt(s+13),ang=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI+90;
  v.setAttribute('transform',`translate(${f(x)} ${f(y)}) rotate(${f(ang)}) ${v.dataset.v}`);
  o.li.forEach((e,j)=>e.classList.toggle('on',s>=o.marca[j]-6));
 };
 if(parado){R.forEach(o=>desenha(o,o.fim));return()=>{}}
 el.classList.add('anda');
 let q=0,perto=false,s=R.map(o=>o.ini);
 const alvo=o=>{const b=el.getBoundingClientRect(),e=b.width/390,[y0,f0,y1,f1]=M.rola,a=f0*innerHeight-y0*e,z=f1*innerHeight-y1*e;return o.ini+(o.fim-o.ini)*Math.max(0,Math.min(1,(a-b.top)/(a-z)))};
 const passo=()=>{q=0;let vivo=false;R.forEach((o,i)=>{const d=alvo(o)-s[i];if(Math.abs(d)>.15){s[i]+=Math.max(-8,Math.min(8,d*.12));vivo=true;desenha(o,s[i])}});if(vivo&&perto)q=requestAnimationFrame(passo)};
 const pede=()=>{if(!q&&perto)q=requestAnimationFrame(passo)};
 const io=new IntersectionObserver(es=>{perto=es[es.length-1].isIntersecting;pede()},{rootMargin:'25% 0px'});
 R.forEach(o=>desenha(o,0));io.observe(el);addEventListener('scroll',pede,{passive:true});addEventListener('resize',pede);
 return()=>{io.disconnect();cancelAnimationFrame(q);perto=false;removeEventListener('scroll',pede);removeEventListener('resize',pede)};
}
