/* Rota do passeio: costa vista de cima, com o veículo andando conforme a página rola.
   Norte para cima. A linha da praia e a posição das paradas seguem o mapa real (OpenStreetMap); as distâncias foram ajustadas para caber na tela.
   Coordenadas numa tela de 390 de largura. pt: pontos por onde passa;
   pr: [x, y, lado do nome, desce quanto, cor], na ordem do passeio; n: posição da bússola. */
const PER='#FFF8EB',PET='#17434D';
const MAPAS={
 lancha:{h:670,n:[50,612],rotas:[{v:'lancha',cor:PER,tam:34,
  saida:{x:109,y:318,l:'d',dy:-26,cor:PET},
  pt:[[109,318],[130,354],[192,390],[272,418],[314,484],[285,556],[236,512],[188,452],[146,416],[92,406],[106,370],[148,338],[214,314],[284,272],[326,224],[306,180],[330,160],[354,180],[357,224]],
  pr:[[285,556,'d',45],[92,406,'k',0],[306,180,'d',-14,PET]]}]},
 buggy:{h:670,n:[338,530],rotas:[{v:'buggy',cor:PET,tam:34,
  saida:{x:124,y:500,l:'a',dy:0},
  pt:[[124,500],[90,510],[62,538],[52,574],[66,604],[92,606],[107,580],[123,546],[148,504],[176,452],[214,404],[256,352],[276,300],[272,250],[278,204],[308,160],[322,126],[322,104]],
  pr:[[92,606,'e',-5,PER],[256,352,'d',-20],[272,250,'d',-4],[308,160,'d',-6]]}]},
 combo:{h:700,n:[344,176],rotas:[
  {v:'lancha',cor:PER,tam:25,saida:{x:174,y:448},pt:[[174,448],[232,460],[304,488],[342,554],[318,632],[262,604],[204,578],[170,520],[178,486],[208,456],[244,412],[260,342],[268,306],[296,284],[334,284]],pr:[[318,632,'d',25],[170,520,'e',4],[260,342,'e',4]]},
  {v:'buggy',cor:PET,tam:25,saida:{x:92,y:490},pt:[[92,490],[62,500],[38,526],[30,562],[40,588],[60,596],[73,574],[87,540],[108,500],[136,448],[172,398],[212,342],[230,292],[228,238],[232,194],[262,150],[274,118],[274,96]],pr:[[60,596,'e',0,PER],[212,342,'d',-14],[228,238,'d',-2],[262,150,'d',-4]]}]}
};
const VEIC={lancha:{src:'c/lancha-topo.webp?v=6',w:240,h:526,cx:120,cy:150,e:.35},buggy:{src:'c/buggy-topo.webp?v=6',w:160,h:228,cx:80,cy:112,e:.35}};

/* nomes[i]: textos das paradas da rota i. extra fica fixo na janela; noMapa anda com o mapa. Devolve o HTML da seção. */
function trajetoHTML(k,nomes,extra='',noMapa=''){
 const M=MAPAS[k],pc=(v,t)=>(v/t*100).toFixed(3)+'%';
 return `<div class="percurso"><div class="janela r-${k}"><div class="rota" data-rota="${k}" style="aspect-ratio:390/${M.h}"><img class="mapa" src="c/rota-${k}.webp?v=6" alt="" width="1170" height="${M.h*3}" loading="lazy">
  <svg viewBox="0 0 390 ${M.h}" aria-hidden="true">${M.rotas.map(r=>`<g style="--c:${r.cor}"><path class="falta-ir"/><path class="ja a"/><path class="ja b"/></g>`).join('')}</svg>
  ${M.rotas.map((r,i)=>`${r.saida?`<p class="saida ${r.saida.l}" style="--d:${r.saida.dy/3.9}cqw;--x:${pc(r.saida.x,390)};--y:${pc(r.saida.y,M.h)};--c:${r.saida.cor||r.cor}"><i class="pino ini on"></i>${k==='combo'?'':`<span><small>Saída</small>${nomes[i].saida.replace(/^Rua da /,'Rua da<br>')}</span>`}</p>`:''}
  <ol class="nomes" style="--c:${r.cor};--t:${r.tam/3.9}cqw">${r.pr.map(([x,y,l,d,c],j)=>`<li class="${l}" style="${c?`--c:${c};`:''}--d:${(d/3.9).toFixed(2)}cqw;--x:${pc(x,390)};--y:${pc(y,M.h)}"><i class="pino">${j+1}</i><span>${nomes[i].paradas[j]}</span></li>`).join('')}</ol>`).join('')}
  <svg viewBox="0 0 390 ${M.h}" aria-hidden="true">${M.rotas.map(r=>{const v=VEIC[r.v],e=v.e*(k==='combo'?.76:1);return `<image class="veic" href="${v.src}" width="${v.w}" height="${v.h}" data-v="translate(${-v.cx*e} ${-v.cy*e}) scale(${e})"/>`}).join('')}</svg>${noMapa}
  <span class="norte" style="--x:${pc(M.n[0],390)};--y:${pc(M.n[1],M.h)}" aria-hidden="true"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="28.5"/><path d="M30 8l7 22-7-4-7 4z" class="c"/><path d="M30 52l7-22-7 4-7-4z"/></svg><b>N</b></span>
  <span class="pilula ilus">Mapa ilustrativo</span></div>${extra}</div></div>`;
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
 // Se o mapa for mais alto que o espaço livre da tela, ele desliza dentro da janela acompanhando o veículo.
 const jan=el.parentElement,pai=jan.parentElement,EXTRA=380,TOPO=56,BARRA=76;pai.style.setProperty('--extra',EXTRA+'px');jan.classList.add('anda');
 let q=0,perto=false,s=R.map(o=>o.ini),alt=0,livre=0,cam=null;
 const mede=()=>{alt=el.offsetHeight;livre=Math.min(jan.offsetHeight,innerHeight-TOPO-BARRA);jan.classList.toggle('curta',alt-livre>40)};
 const camera=ja=>{const y=R.reduce((m,o)=>m+o.y,0)/R.length*el.offsetWidth/390,c=Math.max(0,Math.min(alt-livre,y-livre/2)),d=cam===null||ja?c-(cam||0):(c-cam)*.12;cam=(cam||0)+d;el.style.transform=`translate3d(0,${(-cam).toFixed(1)}px,0)`;return Math.abs(d)>.05};
 const alvo=o=>{const p=(TOPO+110-pai.getBoundingClientRect().top)/(EXTRA+70);return o.ini+(o.fim-o.ini)*Math.max(0,Math.min(1,p))};
 const passo=()=>{q=0;let vivo=false;R.forEach((o,i)=>{const d=alvo(o)-s[i];if(Math.abs(d)>.15){s[i]+=Math.max(-12,Math.min(12,d*.12));vivo=true;desenha(o,s[i])}});if(camera())vivo=true;if(vivo&&perto)q=requestAnimationFrame(passo)};
 const pede=()=>{if(!q&&perto)q=requestAnimationFrame(passo)};
 const io=new IntersectionObserver(es=>{perto=es[es.length-1].isIntersecting;pede()},{rootMargin:'25% 0px'});
 R.forEach(o=>desenha(o,0));mede();camera(true);io.observe(jan);addEventListener('scroll',pede,{passive:true});const muda=()=>{mede();if(!perto)camera(true);pede()};addEventListener('resize',muda);
 return()=>{io.disconnect();cancelAnimationFrame(q);perto=false;removeEventListener('scroll',pede);removeEventListener('resize',muda)};
}
