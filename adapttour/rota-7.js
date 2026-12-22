/* Rota do passeio: costa vista de cima, com o veículo andando conforme a página rola.
   Norte para cima. A linha da praia e a posição das paradas seguem o mapa real (OpenStreetMap); as distâncias foram ajustadas para caber na tela.
   Coordenadas numa tela de 390 de largura. pt: pontos por onde passa;
   pr: [x, y, lado do nome, desce quanto, cor], na ordem do passeio; n: posição da bússola.
   u: altura com conteúdo; daí até h é sobra de paisagem, que aparece em telas mais altas. */
const PER='#FFF8EB',PET='#17434D';
const MAPAS={
 lancha:{h:700,u:512,n:[50,452],rotas:[{v:'lancha',cor:PER,tam:31,
  saida:{x:109,y:260,l:'d',dy:-26,cor:PET},
  pt:[[109,260],[136,284],[200,298],[272,310],[322,346],[328,400],[285,450],[260,406],[240,360],[200,336],[146,330],[92,330],[106,302],[148,276],[214,257],[284,223],[326,185],[306,150],[330,134],[354,150],[357,185]],
  pr:[[285,450,'k',0],[92,330,'j',0],[306,150,'d',-2,PET]]}]},
 buggy:{h:700,u:512,n:[338,404],rotas:[{v:'buggy',cor:PET,tam:31,
  saida:{x:124,y:415,l:'a',dy:0},
  pt:[[124,415],[90,423],[62,445],[52,473],[66,496],[92,498],[107,478],[123,451],[148,418],[176,378],[214,340],[256,300],[276,259],[272,220],[278,184],[308,150],[322,123],[322,94]],
  pr:[[92,498,'e',-4,PER],[256,300,'d',-2],[272,220,'d',-2],[308,150,'d',-2]]}]},
 combo:{h:700,u:528,n:[346,150],rotas:[
  {v:'lancha',cor:PER,tam:24,saida:{x:174,y:357},pt:[[174,357],[232,367],[304,389],[342,434],[318,481],[284,459],[236,453],[194,441],[170,414],[178,387],[208,364],[244,329],[260,275],[268,247],[296,230],[334,230]],pr:[[318,481,'d',23],[170,414,'e',3],[260,275,'e',2]]},
  {v:'buggy',cor:PET,tam:24,saida:{x:92,y:390},pt:[[92,390],[62,398],[38,418],[30,446],[40,467],[60,473],[73,456],[87,429],[108,398],[136,357],[172,318],[212,275],[230,236],[228,194],[232,159],[262,125],[274,100],[274,78]],pr:[[60,473,'e',0,PER],[212,275,'d',-2],[228,194,'d',-2],[262,125,'d',-2]]}]}
};
const VEIC={lancha:{src:'c/lancha-topo.webp?v=6',w:240,h:526,cx:120,cy:150,e:.35},buggy:{src:'c/buggy-topo.webp?v=6',w:160,h:228,cx:80,cy:112,e:.35}};

/* nomes[i]: textos das paradas da rota i. extra: títulos sobre o mapa. Devolve o HTML da seção. */
function trajetoHTML(k,nomes,extra=''){
 const M=MAPAS[k],pc=(v,t)=>(v/t*100).toFixed(3)+'%';
 return `<div class="percurso"><div class="janela r-${k}"><div class="rota" data-rota="${k}" style="aspect-ratio:390/${M.h}"><img class="mapa" src="c/rota-${k}-7.webp" alt="" width="1170" height="${M.h*3}" loading="lazy">
  <svg viewBox="0 0 390 ${M.h}" aria-hidden="true">${M.rotas.map(r=>`<g style="--c:${r.cor}"><path class="falta-ir"/><path class="ja a"/><path class="ja b"/></g>`).join('')}</svg>
  ${M.rotas.map((r,i)=>`${r.saida?`<p class="saida ${r.saida.l}" style="--d:${r.saida.dy/3.9}cqw;--x:${pc(r.saida.x,390)};--y:${pc(r.saida.y,M.h)};--c:${r.saida.cor||r.cor}"><i class="pino ini on"></i>${k==='combo'?'':`<span><small>Saída</small>${nomes[i].saida.replace(/^Rua da /,'Rua da<br>')}</span>`}</p>`:''}
  <ol class="nomes" style="--c:${r.cor};--t:${r.tam/3.9}cqw">${r.pr.map(([x,y,l,d,c],j)=>`<li class="${l}" style="${c?`--c:${c};`:''}--d:${(d/3.9).toFixed(2)}cqw;--x:${pc(x,390)};--y:${pc(y,M.h)}"><i class="pino">${j+1}</i><span>${nomes[i].paradas[j]}</span></li>`).join('')}</ol>`).join('')}
  <svg viewBox="0 0 390 ${M.h}" aria-hidden="true">${M.rotas.map(r=>{const v=VEIC[r.v],e=v.e*(k==='combo'?.76:1);return `<image class="veic" href="${v.src}" width="${v.w}" height="${v.h}" data-v="translate(${-v.cx*e} ${-v.cy*e}) scale(${e})"/>`}).join('')}</svg>${extra}
  <span class="norte" style="--x:${pc(M.n[0],390)};--y:${pc(M.n[1],M.h)}" aria-hidden="true"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="28.5"/><path d="M30 8l7 22-7-4-7 4z" class="c"/><path d="M30 52l7-22-7 4-7-4z"/></svg><b>N</b></span>
  <span class="pilula ilus">Mapa ilustrativo</span></div></div></div>`;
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
  o.y=y;v.setAttribute('transform',`translate(${f(x)} ${f(y)}) rotate(${f(ang)}) ${v.dataset.v}`);
  o.li.forEach((e,j)=>e.classList.toggle('on',s>=o.marca[j]-6));
 };
 if(parado){R.forEach(o=>desenha(o,o.fim));return()=>{}}
 // a janela fica presa na tela por EXTRA px de rolagem, tempo de o veículo fazer a rota inteira.
 // Só em telas muito baixas, onde as paradas não cabem de uma vez, o mapa desliza dentro da janela acompanhando o veículo.
 const jan=el.parentElement,pai=jan.parentElement,EXTRA=380,TOPO=56,BARRA=76;pai.style.setProperty('--extra',EXTRA+'px');jan.classList.add('anda');
 let q=0,perto=false,s=R.map(o=>o.ini),fundo=0,livre=0,cam=null,itens=[];
 const mede=()=>{fundo=M.u*el.offsetWidth/390;livre=Math.min(jan.offsetHeight,innerHeight-TOPO-BARRA);const z=el.getBoundingClientRect().top;itens=[...el.querySelectorAll('.nomes li,.saida,.norte,.ilus,h2,h3')].map(e=>{const r=(e.children.length?[...e.children]:[e]).map(c=>c.getBoundingClientRect());return[e,Math.min(...r.map(b=>b.top))-z,Math.max(...r.map(b=>b.bottom))-z]})};
 const camera=ja=>{const y=R.reduce((m,o)=>m+o.y,0)/R.length*el.offsetWidth/390,c=Math.max(0,Math.min(fundo-livre,y-livre/2)),d=cam===null||ja?c-(cam||0):(c-cam)*.12;cam=(cam||0)+d;el.style.transform=`translate3d(0,${(-cam).toFixed(1)}px,0)`;
  // nome que ficaria cortado na borda some por inteiro
  itens.forEach(([e,a,b])=>e.classList.toggle('fora',a<cam-2||b>cam+livre+2));return Math.abs(d)>.05};
 const alvo=o=>{const p=(TOPO+110-pai.getBoundingClientRect().top)/(EXTRA+70);return o.ini+(o.fim-o.ini)*Math.max(0,Math.min(1,p))};
 const passo=()=>{q=0;let vivo=false;R.forEach((o,i)=>{const d=alvo(o)-s[i];if(Math.abs(d)>.15){s[i]+=Math.max(-12,Math.min(12,d*.12));vivo=true;desenha(o,s[i])}});if(camera())vivo=true;if(vivo&&perto)q=requestAnimationFrame(passo)};
 const pede=()=>{if(!q&&perto)q=requestAnimationFrame(passo)};
 const io=new IntersectionObserver(es=>{perto=es[es.length-1].isIntersecting;pede()},{rootMargin:'25% 0px'});
 R.forEach(o=>desenha(o,0));mede();camera(true);io.observe(jan);addEventListener('scroll',pede,{passive:true});const muda=()=>{mede();if(!perto)camera(true);pede()};addEventListener('resize',muda);
 return()=>{io.disconnect();cancelAnimationFrame(q);perto=false;removeEventListener('scroll',pede);removeEventListener('resize',muda)};
}
