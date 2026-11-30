/* The Moral Courtroom. Data is computed by scripts/prepare_data.py; no remote APIs. */
'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const V=['NTA','YTA','ESH','NAH'];
const COLORS={NTA:'#50715c',YTA:'#c7734e',ESH:'#c2a060',NAH:'#869da4'};
const LABELS={NTA:'Not the asshole',YTA:'You’re the asshole',ESH:'Everyone sucks',NAH:'No assholes here'};
const INK='#273c37', MUTED='#72776b', PAPER='#f5f2ea';
const fmt=n=>Number(n).toLocaleString('en-US'), pct=n=>d3.format('.1%')(n), total=c=>V.reduce((s,v)=>s+(c[v]||0),0);
const fault=c=>((c.YTA||0)+(c.ESH||0))/total(c);
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let DATA, currentCase=0, vote=null, revealed=false, storyIndex=-1, activeTab='context', focusTopic='All', wordMode='blame', exportRows=[];
const CASE_ORDER=['8u5i48','9pmu6u','a0edyl','a4egj1','8m7rr9','9o81rm'];
let storyRenderTarget=null;
const reducedMotion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function svgAt(id,w,h,label){if(id==='#viz-one'||id==='#viz-two')d3.select(id).selectAll('*').interrupt('explore');return d3.select(id==='#story-chart'&&storyRenderTarget?storyRenderTarget:id).html('').append('svg').attr('viewBox',`0 0 ${w} ${h}`).attr('role','img').attr('aria-label',label)}
function tip(event,html){const t=$('#tooltip');t.innerHTML=html;t.hidden=false;let x=event.clientX??20,y=event.clientY??20;if(event.type==='focus'){const r=event.target.getBoundingClientRect();x=r.x+r.width/2;y=r.y}const w=t.offsetWidth,h=t.offsetHeight;t.style.left=Math.max(8,Math.min(innerWidth-w-8,x+14))+'px';t.style.top=Math.max(8,Math.min(innerHeight-h-8,y+14))+'px'}
function hideTip(){$('#tooltip').hidden=true}
function inspect(selection,fn){selection.attr('tabindex',0).on('pointermove',(e,d)=>tip(e,fn(d))).on('pointerleave',hideTip).on('focus',(e,d)=>tip(e,fn(d))).on('blur',hideTip);return selection}
function legendHTML(){return V.map(v=>`<span><i style="background:${COLORS[v]}"></i>${v}</span>`).join('')}
function label(svg,text,x,y,anchor='start',size=10,color=MUTED){return svg.append('text').attr('x',x).attr('y',y).attr('text-anchor',anchor).attr('font-family','Sans,Arial,sans-serif').attr('font-size',size).attr('fill',color).text(text)}
function person(g,x,y,size,color,angle=0){const p=g.append('g').attr('transform',`translate(${x},${y}) rotate(${angle}) scale(${size})`);p.append('circle').attr('cy',-8).attr('r',3.7).attr('fill',color);p.append('path').attr('d','M-6 7 Q-6-3 0-3 Q6-3 6 7 Z').attr('fill',color);return p}
function drawHero(){const svg=d3.select('#courtroom');const rand=d3.randomLcg(.478);const shades=['#526854','#91a08b','#c0c6b1','#768372','#a5ad98','#c2a060','#c7734e','#798f8f'];const points=[];for(let ring=0;ring<5;ring++){const n=16+ring*8;for(let j=0;j<n;j++){let a=j/n*Math.PI*2+.2*ring,r=150+ring*35;let x=325+Math.cos(a)*r,y=315+Math.sin(a)*r*.72;if(y<330||x<170||x>470||y>440)points.push({x:x+(rand()-.5)*17,y:y+(rand()-.5)*12,s:.7+rand()*.35,c:shades[Math.floor(rand()*shades.length)]})}}points.sort((a,b)=>a.y-b.y).forEach(p=>person(svg,p.x,p.y,p.s,p.c));svg.append('ellipse').attr('cx',326).attr('cy',439).attr('rx',130).attr('ry',28).attr('fill','#dfe2d4');const scale=svg.append('g').attr('transform','translate(325,282)');scale.append('path').attr('d','M-62 149L62 149L49 157L-49 157Z').attr('fill','#526551');scale.append('path').attr('d','M-9 146L-5 20L5 20L9 146Z').attr('fill','#6f8061');scale.append('circle').attr('cy',20).attr('r',10).attr('fill','#839274');const beam=scale.append('g').attr('transform','rotate(-9 0 20)');beam.append('path').attr('d','M-119 20L119 20').attr('stroke',INK).attr('stroke-width',6).attr('stroke-linecap','round');for(const side of [-1,1]){let x=side*109;beam.append('path').attr('d',`M${x} 20L${x-42} 105M${x} 20L${x+42} 105`).attr('stroke','#7c876e').attr('stroke-width',1.4).attr('fill','none');beam.append('path').attr('d',`M${x-47} 105Q${x} 153 ${x+47} 105Z`).attr('fill',side===-1?'#c7734e':'#657e61');beam.append('path').attr('d',`M${x-47} 105H${x+47}`).attr('stroke',INK).attr('stroke-width',2)}scale.append('path').attr('d','M-20 145L0 111L20 145Z').attr('fill','#839274');label(svg,'THE STORY',208,492,'middle',8);label(svg,'THE JUDGMENT',443,492,'middle',8);svg.append('path').attr('d','M290 509Q325 526 360 509').attr('fill','none').attr('stroke','#a6ae99').attr('stroke-width',1);}
function renderScale(){const previousAngle=Number($('#fulcrum').dataset.angle||0);const svg=d3.select('#fulcrum').html('');svg.append('ellipse').attr('cx',270).attr('cy',325).attr('rx',170).attr('ry',17).attr('fill','#dce1d2');const c=DATA?.cases[currentCase];let angle=revealed?(c.verdict==='NTA'?-10:c.verdict==='YTA'?10:0):0;svg.append('path').attr('d','M238 320L270 205L302 320Z').attr('fill','#d1d8c4').attr('stroke','#76866a').attr('stroke-width',1.5);svg.append('line').attr('x1',218).attr('x2',322).attr('y1',321).attr('y2',321).attr('stroke',INK).attr('stroke-width',2);const g=svg.append('g').attr('transform',`translate(270 180) rotate(${reducedMotion()?angle:previousAngle})`);svg.node().dataset.angle=String(angle);if(!reducedMotion())g.transition().duration(850).ease(d3.easeCubicInOut).attr('transform',`translate(270 180) rotate(${angle})`);g.append('path').attr('d','M-164 0H164').attr('stroke',INK).attr('stroke-width',3).attr('stroke-linecap','round');g.append('circle').attr('r',6).attr('fill',PAPER).attr('stroke',INK).attr('stroke-width',2);for(let s of [-1,1]){let x=s*145;g.append('path').attr('d',`M${x} 0L${x-42} 94M${x} 0L${x+42} 94`).attr('fill','none').attr('stroke','#8d9981').attr('stroke-width',1.3);g.append('path').attr('d',`M${x-49} 94Q${x} 137 ${x+49} 94Z`).attr('fill',s===-1?'#c5cdb9':'#b4c1a6').attr('stroke','#7f8e72').attr('stroke-width',1);label(g,s===-1?'NTA':'YTA',x,153,'middle',9)}if(revealed){let x=c.verdict==='NTA'?-145:c.verdict==='YTA'?145:0;g.append('circle').attr('cx',x).attr('cy',x?83:-19).attr('r',11).attr('fill',INK);label(g,c.verdict,x,x?86:-16,'middle',6,PAPER)}if(vote){let x={NTA:-145,YTA:145,ESH:0,NAH:0}[vote],y=x?65:-45;g.append('circle').attr('cx',x).attr('cy',y).attr('r',8).attr('fill','#c7734e');g.append('circle').attr('cx',x).attr('cy',y).attr('r',12).attr('fill','none').attr('stroke','#c7734e').attr('stroke-dasharray','2 3')}
label(svg,revealed?'RECORD UNSEALED':'AWAITING YOUR JUDGMENT',270,90,'middle',8);if(revealed&&(c.verdict==='ESH'||c.verdict==='NAH'))label(svg,'Shared blame / no blame stays at the center',270,360,'middle',8);}
function showCase(){vote=null;revealed=false;const c=DATA.cases[currentCase];$('#case-number').textContent=`CASE FILE / ${String(currentCase+1).padStart(3,'0')}`;$('#case-topic').textContent=c.topic.toUpperCase();$('#case-title').textContent=c.title.replace(/^aita\b/i,'AITA');$('#case-body').textContent=c.text;$('#case-body').scrollTop=0;$('#original-case').href=`https://www.reddit.com/comments/${c.id}/`;$('#vote-options').innerHTML=V.map(v=>`<button class="vote-button" data-vote="${v}" aria-pressed="false"><strong>${v}</strong><span>${LABELS[v]}</span></button>`).join('');$$('[data-vote]').forEach(b=>b.onclick=()=>revealCase(b.dataset.vote));$('#verdict-result').hidden=true;$('#skip-case').hidden=false;$('#scale-note').innerHTML='The record is sealed.<br>Cast your vote to reveal the balance.';renderScale()}
function revealCase(v){vote=v;revealed=true;const c=DATA.cases[currentCase];$$('[data-vote]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vote===v)));$('#skip-case').hidden=true;const match=v===c.verdict;$('#verdict-result').hidden=false;$('#verdict-result').innerHTML=`<strong>${v?(match?'You and the recorded verdict agree.':'You see it differently from the recorded verdict.'):'The record is unsealed.'}</strong>The archived verdict was <b>${c.verdict}</b> — ${LABELS[c.verdict].toLowerCase()}. This is a label attached to the post, not a breakdown of every voter’s opinion.`;$('#scale-note').innerHTML=`${v?`You chose <strong>${v}</strong>. `:''}The record says <strong>${c.verdict}</strong>.<br>${v?(match?'A shared answer. Perhaps for different reasons.':'A different answer. The disagreement is part of the story.'):'Now follow the evidence beyond this one case.'}`;renderScale()}
function drawCrowd(){const svg=svgAt('#story-chart',680,420,'1,200 proportional marks grouped by recorded verdict');const n=1200, sums=V.map(v=>Math.round(DATA.counts[v]/total(DATA.counts)*n));sums[0]+=n-d3.sum(sums);const positions=[];let start=0;V.forEach((v,vi)=>{const cols=36,rows=Math.ceil(sums[vi]/cols);for(let j=0;j<sums[vi];j++)positions.push({x:48+(j%cols)*10.2,y:55+start+Math.floor(j/cols)*7,v});label(svg,`${v} · ${pct(DATA.counts[v]/total(DATA.counts))}`,450,65+start,'start',12,COLORS[v]);label(svg,`${fmt(DATA.counts[v])} posts`,450,83+start,'start',9);start+=rows*7+24});svg.selectAll('circle').data(positions).join('circle').attr('cx',d=>d.x).attr('cy',d=>d.y).attr('r',2.5).attr('fill',d=>COLORS[d.v]);label(svg,'A PROPORTIONAL VIEW OF THE FULL ARCHIVE',48,407,'start',8);}
function drawAge(id='#story-chart',filter='All'){const src=filter==='All'?DATA.ages:Object.entries(DATA.ageTopics[filter]||{}).map(([age,counts])=>({age:+age,counts}));const sample=DATA.sample.filter(d=>filter==='All'||d.topic===filter);const svg=svgAt(id,680,420,'Sampled posts by extracted poster age and verdict; each dot is one post');const x=d3.scaleLinear().domain([13,85]).range([45,650]);const y=d3.scalePoint().domain(V).range([70,315]);for(const v of V){svg.append('line').attr('x1',45).attr('x2',650).attr('y1',y(v)).attr('y2',y(v)).attr('stroke','#dce0d3');label(svg,v,15,y(v)+3,'start',9,COLORS[v])}const rand=d3.randomLcg(.478);const dots=sample.map(d=>({...d,x:x(d.age)+(rand()-.5)*4,y:y(d.verdict)+(rand()-.5)*58}));inspect(svg.selectAll('circle').data(dots).join('circle').attr('cx',d=>d.x).attr('cy',d=>d.y).attr('r',2.4).attr('fill',d=>COLORS[d.verdict]).attr('opacity',.65),d=>`<strong>Age ${d.age} · ${d.verdict}</strong>${escapeHTML(d.topic)}<br>One real post in the seeded sample`);svg.append('g').attr('class','axis').attr('transform','translate(0 360)').call(d3.axisBottom(x).tickValues([15,25,35,45,55,65,75,85]).tickSize(4));label(svg,'EXTRACTED POSTER AGE',350,397,'middle',8);const sum=src.reduce((a,d)=>a+total(d.counts),0);return sum}
function drawFlow(){const svg=svgAt('#story-chart',680,420,'Flows from keyword-derived conflict topics to recorded verdicts');const topics=[...DATA.topics].sort((a,b)=>total(b.counts)-total(a.counts));const nodes=[...topics.map(t=>({name:t.name})),...V.map(v=>({name:v}))];const links=topics.flatMap((t,i)=>V.map((v,j)=>({source:i,target:topics.length+j,value:t.counts[v]||0,verdict:v,topic:t.name}))).filter(d=>d.value>0);const graph=d3.sankey().nodeWidth(8).nodePadding(10).extent([[100,20],[590,385]])({nodes,links});inspect(svg.append('g').selectAll('path').data(graph.links).join('path').attr('d',d3.sankeyLinkHorizontal()).attr('fill','none').attr('stroke',d=>COLORS[d.verdict]).attr('stroke-opacity',.28).attr('stroke-width',d=>Math.max(1,d.width)).attr('class','chart-mark'),d=>`<strong>${escapeHTML(d.topic)} → ${d.verdict}</strong>${fmt(d.value)} posts`);svg.append('g').selectAll('rect').data(graph.nodes).join('rect').attr('x',d=>d.x0).attr('y',d=>d.y0).attr('height',d=>d.y1-d.y0).attr('width',d=>d.x1-d.x0).attr('fill',d=>COLORS[d.name]||'#77866c');graph.nodes.forEach(d=>label(svg,d.name,d.x0<300?d.x0-9:d.x1+10,(d.y0+d.y1)/2+3,d.x0<300?'end':'start',9));}
function renderStory(i){if(i===storyIndex)return;
const previousIndex=storyIndex;
storyIndex=i;
hideTip();const modes=[['THE ARCHIVE / VERDICT DISTRIBUTION','The shape of a collective judgment','PROPORTIONAL MARKS',`1,200 marks scaled to the full archive. Rounding is confined to these illustrative marks; percentages use all ${fmt(DATA.meta.validPosts)} retained posts.`],['THE AGE SUBSET / POSTER & VERDICT','Who is asking to be judged?','SEEDED SAMPLE',`${fmt(DATA.meta.sampleSize)} posts sampled from ${fmt(DATA.meta.agePosts)} with a first-person age marker. Horizontal position encodes age; vertical jitter only separates marks.`],['THE ARCHIVE / TOPIC → VERDICT','Many conflicts. Four possible endings.','ALL RETAINED POSTS','Topics are assigned by keyword rules, not manually verified labels. Counts are posts, not individual votes.']][i];$('#story-chart-kicker').textContent=modes[0];$('#story-chart-title').textContent=modes[1];$('#story-chart-badge').textContent=modes[2];$('#story-chart-note').textContent=modes[3];$('#story-legend').innerHTML=legendHTML();
// Build the complete next SVG offscreen. Never animate individual data points
// between these different populations or leave partially drawn charts on screen.
const staging=document.createElement('div');
storyRenderTarget=staging;
try { [drawCrowd,drawAge,drawFlow][i](); }
finally { storyRenderTarget=null; }
const next=staging.firstElementChild;
const host=$('#story-chart');
const previous=host.lastElementChild;
for(const layer of Array.from(host.children)) {
  layer.getAnimations().forEach(animation=>animation.cancel());
  if(layer!==previous)layer.remove();
}
next.dataset.chapter=String(i);
host.append(next);
host.dataset.chapter=String(i);
$$('.story-step').forEach((step,index)=>step.classList.toggle('is-active',index===i));
if(previous && !reducedMotion()) {
  previous.setAttribute('aria-hidden','true');
  previous.setAttribute('inert','');
  previous.style.pointerEvents='none';
  previous.querySelectorAll('[tabindex]').forEach(mark=>mark.setAttribute('tabindex','-1'));
  const direction=i>previousIndex?1:-1;
  const exit=previous.animate([
    {opacity:1,transform:'translateY(0)'},
    {opacity:0,transform:`translateY(${-direction*6}px)`}
  ],{duration:300,easing:'ease-out',fill:'forwards'});
  exit.finished.then(()=>previous.remove()).catch(()=>{});
  const enter=next.animate([
    {opacity:0,transform:`translateY(${direction*10}px)`},
    {opacity:1,transform:'translateY(0)'}
  ],{duration:680,delay:100,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});
  host.dataset.transitioning='true';
  enter.finished.then(()=>{
    if(host.lastElementChild===next)delete host.dataset.transitioning;
  }).catch(()=>{});
  for(const selector of ['#story-chart-title','#story-chart-note']) {
    const element=$(selector);
    element.getAnimations().forEach(animation=>animation.cancel());
    element.animate([{opacity:.35},{opacity:1}],{duration:500,easing:'ease-out'});
  }
} else {
  if(previous)previous.remove();
  delete host.dataset.transitioning;
}
$('#story-page').textContent=`0${i+1} / 03`;$('#story-prev').disabled=i===0;$('#story-next').disabled=i===2;}
function barChart(id,topics,selected='All'){const svg=svgAt(id,700,465,'Stacked verdict proportions by conflict topic');const x=d3.scaleLinear().domain([0,1]).range([100,646]);const y=d3.scaleBand().domain(topics.map(t=>t.name)).range([18,407]).padding(.36);for(let p of [0,.25,.5,.75,1]){svg.append('line').attr('x1',x(p)).attr('x2',x(p)).attr('y1',12).attr('y2',418).attr('stroke','#e0e2d8');label(svg,d3.format('.0%')(p),x(p),439,'middle',9)}for(const t of topics){const n=total(t.counts);let accum=0;label(svg,t.name,90,y(t.name)+y.bandwidth()/2+3,'end',10);for(const v of V){const val=(t.counts[v]||0)/n;const r=svg.append('rect').datum({t,v,n,val}).attr('x',x(accum)).attr('y',y(t.name)).attr('width',Math.max(0,x(val)-x(0))).attr('height',y.bandwidth()).attr('fill',COLORS[v]).attr('opacity',selected==='All'||t.name===selected?1:.25).attr('class','chart-mark').attr('data-motion-key',`topic-${t.name}-${v}`).property('__exploreMotion',{from:{x:100,width:0,opacity:0},delay:topics.indexOf(t)*28}).attr('role','button').attr('aria-label',`${t.name}, ${v}, ${pct(val)}, select topic`).on('click',()=>chooseTopic(t.name)).on('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();chooseTopic(t.name)}});inspect(r,d=>`<strong>${escapeHTML(d.t.name)} · ${d.v}</strong>${pct(d.val)} · ${fmt(d.t.counts[d.v]||0)} of ${fmt(d.n)} posts<br>Select to focus this topic`);accum+=val;}}}
function selectedCard(id,counts,title,subtitle){const svg=svgAt(id,460,465,`Verdict breakdown for ${title}`);const n=total(counts);svg.attr('aria-label',`Verdict breakdown for ${title}: ${fmt(n)} posts`);label(svg,title.toUpperCase(),25,30,'start',9);svg.append('text').attr('x',25).attr('y',101).attr('font-family','Editorial,Georgia,serif').attr('font-size',62).attr('fill',INK).attr('data-motion-key','selection-total').attr('aria-hidden','true').property('__exploreMotion',{number:n,delay:0}).text(fmt(n));label(svg,subtitle,28,128,'start',10);let y=179;for(const v of V){label(svg,v,25,y,'start',11,COLORS[v]);label(svg,pct((counts[v]||0)/n),433,y,'end',11,INK);svg.append('rect').attr('x',25).attr('y',y+10).attr('width',408).attr('height',5).attr('fill','#e1e4d8');const rect=svg.append('rect').datum(v).attr('x',25).attr('y',y+10).attr('width',408*(counts[v]||0)/n).attr('height',5).attr('fill',COLORS[v]).attr('data-motion-key',`selection-${v}`).property('__exploreMotion',{from:{width:0},delay:V.indexOf(v)*65});inspect(rect,v=>`<strong>${v} · ${LABELS[v]}</strong>${fmt(counts[v]||0)} posts`);label(svg,`${fmt(counts[v]||0)} posts`,25,y+34,'start',9);y+=65}label(svg,'POSTER BLAME = YTA + ESH',25,448,'start',8);label(svg,pct(fault(counts)),433,448,'end',12,INK)}
const AGE_BINS=[[13,17],[18,24],[25,34],[35,44],[45,54],[55,85]];
function heatmap(id){const svg=svgAt(id,700,465,'Heatmap of poster blame by extracted age group and topic');const names=DATA.topics.map(t=>t.name);const x=d3.scaleBand().domain(AGE_BINS.map(b=>b.join('–'))).range([100,647]).padding(.07);const y=d3.scaleBand().domain(names).range([20,397]).padding(.1);const color=d3.scaleSequential(d3.interpolateRgb('#e4e9d9','#a44e33')).domain([0,.65]);let rows=[];for(const name of names){label(svg,name,90,y(name)+y.bandwidth()/2+3,'end',10);for(const b of AGE_BINS){let c=Object.fromEntries(V.map(v=>[v,0]));for(let [a,vals] of Object.entries(DATA.ageTopics[name]||{})){if(+a>=b[0]&&+a<=b[1])for(let v of V)c[v]+=vals[v]||0}const n=total(c),rate=fault(c);rows.push({topic:name,age:b.join('–'),n,blame:n?rate:null});const rect=svg.append('rect').datum({name,b,c,n,rate}).attr('x',x(b.join('–'))).attr('y',y(name)).attr('width',x.bandwidth()).attr('height',y.bandwidth()).attr('rx',1).attr('fill',n>=30?color(rate):'#dadfd1').attr('stroke',focusTopic===name?INK:'none').attr('stroke-width',1.5).attr('opacity',focusTopic==='All'||focusTopic===name?1:.3).attr('data-motion-key',`heat-${name}-${b[0]}`).property('__exploreMotion',{from:{opacity:0},delay:names.indexOf(name)*14+AGE_BINS.indexOf(b)*12});inspect(rect,d=>`<strong>${escapeHTML(d.name)} · ages ${d.b.join('–')}</strong>${d.n?pct(d.rate)+' poster blame':'No extracted-age posts'}<br>n = ${fmt(d.n)}${d.n<30?' · small sample; interpret cautiously':''}`);if(n<30)label(svg,'·',x(b.join('–'))+x.bandwidth()/2,y(name)+y.bandwidth()/2+4,'middle',13,INK)}}x.domain().forEach(b=>label(svg,b,x(b)+x.bandwidth()/2,419,'middle',9));label(svg,'EXTRACTED POSTER AGE · DOT = FEWER THAN 30 POSTS',100,452,'start',8);return rows}
function wordChart(id){const baseline=fault(DATA.counts);let words=DATA.words.filter(d=>d.n>=1000&&d.word!=='asshole');words=wordMode==='blame'?words.slice(0,10):wordMode==='support'?[...words].reverse().slice(0,10):words.sort((a,b)=>b.n-a.n).slice(0,10);const svg=svgAt(id,700,465,'Poster blame rate for posts containing selected words');const x=d3.scaleLinear().domain([0,.65]).range([100,647]);const y=d3.scaleBand().domain(words.map(w=>w.word)).range([35,400]).padding(.45);for(let n of [0,.2,.4,.6]){svg.append('line').attr('x1',x(n)).attr('x2',x(n)).attr('y1',27).attr('y2',410).attr('stroke','#e1e4d8');label(svg,pct(n),x(n),435,'middle',9)}svg.append('line').attr('x1',x(baseline)).attr('x2',x(baseline)).attr('y1',22).attr('y2',411).attr('stroke',INK).attr('stroke-dasharray','3 4');label(svg,'ARCHIVE AVERAGE',x(baseline),14,'middle',8);for(const w of words){const yy=y(w.word)+y.bandwidth()/2;label(svg,w.word,90,yy+3,'end',10);svg.append('line').attr('x1',x(0)).attr('x2',x(w.faultRate)).attr('y1',yy).attr('y2',yy).attr('stroke',w.faultRate>baseline?'#d3ad96':'#b8c5aa').attr('stroke-width',3).attr('data-motion-key',`word-line-${w.word}`).property('__exploreMotion',{from:{x2:x(0)},delay:words.indexOf(w)*35});inspect(svg.append('circle').datum(w).attr('cx',x(w.faultRate)).attr('cy',yy).attr('r',6).attr('fill',w.faultRate>baseline?COLORS.YTA:COLORS.NTA).attr('opacity',1).attr('data-motion-key',`word-dot-${w.word}`).property('__exploreMotion',{from:{cx:x(0),opacity:0},delay:words.indexOf(w)*35}),d=>`<strong>“${escapeHTML(d.word)}”</strong>${pct(d.faultRate)} poster blame<br>${fmt(d.n)} posts contain this word<br>Association, not a causal effect`)}label(svg,'POSTER BLAME RATE IN POSTS CONTAINING EACH WORD',100,459,'start',8);return words}
function scoreHistogram(id){const svg=svgAt(id,460,465,'Post score distribution across the archive');const vals=DATA.scoreBins.map((b,i)=>({bin:b,n:d3.sum(V,v=>DATA.scores[v][i])}));const x=d3.scaleBand().domain(vals.map(d=>d.bin)).range([36,440]).padding(.25);const y=d3.scaleLinear().domain([0,d3.max(vals,d=>d.n)]).nice().range([385,55]);for(let t of y.ticks(4)){svg.append('line').attr('x1',36).attr('x2',440).attr('y1',y(t)).attr('y2',y(t)).attr('stroke','#e0e4d6');label(svg,d3.format('.2s')(t),29,y(t)+3,'end',8)}inspect(svg.selectAll('rect').data(vals).join('rect').attr('x',d=>x(d.bin)).attr('y',d=>y(d.n)).attr('width',x.bandwidth()).attr('height',d=>385-y(d.n)).attr('fill','#7f9275').attr('data-motion-key',d=>`score-${d.bin}`).property('__exploreMotion',(d,i)=>({from:{y:385,height:0},delay:i*65})),d=>`<strong>Post score ${d.bin}</strong>${fmt(d.n)} posts · ${pct(d.n/DATA.meta.validPosts)}`);vals.forEach(d=>label(svg,d.bin,x(d.bin)+x.bandwidth()/2,408,'middle',9));label(svg,'POST SCORE BINS · UNEQUAL WIDTHS',36,441,'start',8);label(svg,'Reddit score is engagement, not the verdict vote count.',36,460,'start',8);return vals}
function table(headers,rows){$('#data-table').innerHTML=`<table><thead><tr>${headers.map(h=>`<th scope="col">${escapeHTML(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${escapeHTML(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`}
function chooseTopic(topic){focusTopic=focusTopic===topic?'All':topic;$('#topic-filter').value=focusTopic;renderExplore()}
function renderExploreContent(){hideTip();const data=focusTopic==='All'?DATA.counts:DATA.topics.find(d=>d.name===focusTopic).counts;$('#topic-filter-label').hidden=activeTab==='language';$('#explore-panel').setAttribute('aria-labelledby',`tab-${activeTab}`);$$('[data-tab]').forEach(b=>{b.setAttribute('aria-selected',String(b.dataset.tab===activeTab));b.tabIndex=b.dataset.tab===activeTab?0:-1});$('#viz-two-unit').textContent=focusTopic.toUpperCase();const h=$('#hypotheses');if(activeTab==='context'){$('#explore-title').textContent='Who gets the benefit of the doubt?';$('#explore-desc').textContent='Compare recorded verdicts across automatically classified topics.';h.innerHTML=['All','In-laws','Roommates','Weddings','Money'].map(t=>`<button class="${focusTopic===t?'active':''}" data-preset="${t}">${t==='All'?'The whole courtroom':t}</button>`).join('');$$('[data-preset]').forEach(b=>b.onclick=()=>{focusTopic=b.dataset.preset;$('#topic-filter').value=focusTopic;renderExplore()});$('#viz-one-title').textContent='Verdicts by conflict';$('#viz-one-unit').textContent='SHARE OF POSTS';$('#viz-two-title').textContent='The selected evidence';barChart('#viz-one',DATA.topics,focusTopic);selectedCard('#viz-two',data,focusTopic,'retained posts in this selection');$('#explore-caveat').textContent='Each post has one rule-derived primary topic. Topic labels can be wrong or overlap in real life. A recorded NTA label is not the same as unanimous agreement. Select a bar or a topic to focus the comparison.';exportRows=DATA.topics.filter(t=>focusTopic==='All'||t.name===focusTopic).map(t=>({topic:t.name,...Object.fromEntries(V.map(v=>[v,t.counts[v]||0])),total:total(t.counts)}));table(['Topic',...V,'Total'],exportRows.map(r=>[r.topic,...V.map(v=>fmt(r[v])),fmt(r.total)]));}else if(activeTab==='age'){$('#explore-title').textContent='Does age change the picture?';$('#explore-desc').textContent='Only posts with an explicit first-person age marker appear in this view.';h.innerHTML='<span class="tiny-label">POSTER BLAME = YTA + ESH</span><span style="font-size:9px;color:#72776b">Lighter = lower share · Rust = higher share · Dotted cells = n &lt; 30</span>';$('#viz-one-title').textContent='Age × conflict';$('#viz-one-unit').textContent='POSTER BLAME RATE';$('#viz-two-title').textContent='Age subset breakdown';exportRows=heatmap('#viz-one').filter(r=>focusTopic==='All'||r.topic===focusTopic);let counts=Object.fromEntries(V.map(v=>[v,0]));for(let [topic,ages] of Object.entries(DATA.ageTopics))if(focusTopic==='All'||topic===focusTopic)for(let vals of Object.values(ages))for(let v of V)counts[v]+=vals[v]||0;selectedCard('#viz-two',counts,focusTopic,'posts with an extracted poster age');$('#explore-caveat').textContent='Age comes from conservative first-person text patterns, limited to 13–85. It is unverified and may be misparsed. Missing ages are excluded. This subset is not representative of the full archive, and differences do not establish an age effect.';table(['Topic','Age group','Posts','Poster blame'],exportRows.map(r=>[r.topic,r.age,fmt(r.n),r.blame===null?'—':pct(r.blame)]));}else{$('#explore-title').textContent='The words that travel with a verdict.';$('#explore-desc').textContent='Inspect word associations and how attention is distributed across posts.';h.innerHTML=[['blame','Words with more blame'],['support','Words with less blame'],['common','Most common words']].map(([v,t])=>`<button data-word-mode="${v}" class="${wordMode===v?'active':''}">${t}</button>`).join('');$$('[data-word-mode]').forEach(b=>b.onclick=()=>{wordMode=b.dataset.wordMode;renderExplore()});$('#viz-one-title').textContent='Vocabulary & poster blame';$('#viz-one-unit').textContent='MIN. 1,000 POSTS PER WORD';$('#viz-two-title').textContent='Attention is uneven';$('#viz-two-unit').textContent='ALL RETAINED POSTS';exportRows=wordChart('#viz-one');scoreHistogram('#viz-two');$('#explore-caveat').textContent='A word is counted once per post in the title and body. Stopwords are removed; words need at least 1,000 posts for this comparison. These are unadjusted associations, not predictors or moral-foundation scores. Topic filters do not apply to this view.';table(['Word','Posts containing word','Poster blame'],exportRows.map(r=>[r.word,fmt(r.n),pct(r.faultRate)]));}}
// Explore animation state is separate from the pinned evidence narrative.
// Capture displayed values before replacing an SVG, so rapid filter changes
// continue from the current frame instead of jumping back to zero.
let exploreHasEntered=false, exploreMotionObserver=null;
function captureExploreMotion() {
  const snapshot=new Map();
  $$('.explore-grid [data-motion-key]').forEach(node=>{
    const attributes={};
    for(const attr of Array.from(node.attributes))attributes[attr.name]=attr.value;
    snapshot.set(node.dataset.motionKey,{attributes,text:node.textContent});
  });
  return snapshot;
}
function animateExplore(previous=new Map()) {
  if(reducedMotion())return;
  $$('.explore-grid [data-motion-key]').forEach(node=>{
    const motion=node.__exploreMotion;
    if(!motion)return;
    const mark=d3.select(node);
    const old=previous.get(node.dataset.motionKey);
    if(motion.number!==undefined) {
      const start=old?Number(old.text.replaceAll(',','')):0;
      const end=motion.number;
      mark.text(fmt(start));
      mark.transition('explore').duration(1000).ease(d3.easeCubicOut)
        .tween('text',()=>{
          const interpolate=d3.interpolateNumber(start,end);
          return t=>mark.text(fmt(Math.round(interpolate(t))));
        }).on('end',()=>mark.text(fmt(end)));
      return;
    }
    const target={};
    for(const [attribute,origin] of Object.entries(motion.from)) {
      target[attribute]=node.getAttribute(attribute)??(attribute==='opacity'?1:0);
      mark.attr(attribute,old?.attributes[attribute]??origin);
    }
    const transition=mark.transition('explore')
      .delay(old?0:motion.delay||0).duration(850).ease(d3.easeCubicInOut);
    for(const [attribute,value] of Object.entries(target))transition.attr(attribute,value);
  });
}
function renderExplore() {
  const previous=captureExploreMotion();
  renderExploreContent();
  const grid=$('.explore-grid');
  const rect=grid.getBoundingClientRect();
  if(exploreHasEntered && rect.top<innerHeight && rect.bottom>0)animateExplore(previous);
  if(!exploreMotionObserver) {
    // Play the initial bar reveal when the charts are first seen, not on page load.
    exploreMotionObserver=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)) {
        exploreHasEntered=true;
        animateExplore();
        exploreMotionObserver.disconnect();
      }
    },{threshold:.12});
    exploreMotionObserver.observe(grid);
  }
}

function initMethods(){const m=DATA.meta;$('#method-content').innerHTML=`<p>An interactive visual essay about the stories people bring to r/AmItheAsshole, and the judgments attached to them.</p><div class="method-stats"><div><strong>${fmt(m.sourceRows)}</strong><span>SOURCE ROWS</span></div><div><strong>${fmt(m.validPosts)}</strong><span>RETAINED POSTS</span></div><div><strong>${fmt(m.agePosts)}</strong><span>EXTRACTED AGES</span></div></div><h3>Source & provenance</h3><p>The <a href="${m.url}" target="_blank" rel="noopener">OsamaBsher AITA Reddit dataset on Hugging Face</a>, file <code>cleaned_dataset.csv</code>, downloaded ${m.downloaded}. The source contains IDs, titles, text, verdict labels, two comments and post scores. We use post text, title, ID, verdict and score. Comments are excluded. The separate demographic dataset named in our proposal is not merged into this implementation: no reliable cross-dataset join is assumed.</p><h3>What we computed</h3><ul><li>Keep the four recorded verdicts NTA, YTA, ESH and NAH; deduplicate post IDs and remove missing or deleted text. Exclusions: ${escapeHTML(JSON.stringify(m.excluded))}.</li><li>Age: explicit first-person forms such as “I (24F)” or “I am 24 years old” in the first 1,400 body characters, restricted to 13–85. These are text extractions, not verified demographics. No gender analysis is inferred.</li><li>Topics: 11 keyword dictionaries plus Other; the topic with the most distinct matched keywords wins. Ties use the documented priority in the preprocessing script. Every post receives one primary topic; labels have not been manually validated.</li><li>Language: lowercase alphabetic tokens of at least four letters, counted once per post. A documented stopword list is removed. Word comparisons show YTA + ESH share among posts containing that word, with at least 1,000 posts.</li><li>Score: nonnegative Reddit post score, grouped into bins. It does not measure verdict votes.</li></ul><h3>Reading the visuals</h3><p>The immersive 3D journey uses 400 proportional post units for verdict and topic layouts, allocated by largest remainder. Its age scenes explicitly switch to 400 real records, every fourth record in the seeded age sample. Filtering hides sampled figures, while headline counts and charts use complete matching aggregates. Age-axis position encodes age; depth is spacing only. Characters are posts, not individual jurors. The opening room is illustrative. The persistent-room narrative pattern is inspired by The Pudding’s Life After; the WebGL renderer and procedural figures are original.</p><p>The opening crowd is an illustration. The grouped crowd chart is a 1,200-mark proportional rendering. Age dots are a deterministic reservoir sample of ${fmt(m.sampleSize)} real extracted-age posts (seed ${m.seed}); all heatmaps, flows and bars use aggregate counts, never sampled estimates. Dotted heatmap cells contain fewer than 30 posts. All chart data can be viewed in a table or exported from the evidence room.</p><h3>The custom Moral Fulcrum</h3><p>The beam leans a fixed 10° toward the recorded NTA or YTA label; ESH and NAH remain level with an explicit center badge. A rust token shows the reader’s separate choice. This bespoke glyph links an individual decision to the archive without pretending to encode a vote margin, objective ethics, or an unvalidated NLP score. The comparison persists only while this page remains open.</p><h3>Limits of this courtroom</h3><p>Posts are self-selected, one-sided accounts. Posters, stories, and community judgments may be inaccurate. The archive is not a random sample of people or conflicts. Verdict labels do not expose the number or distribution of votes. Age and topic extraction can be wrong. Differences between groups are descriptive, not causal, and do not establish a universal age threshold. Dictionary-based moral foundation scores are omitted pending validation.</p><h3>People & inspirations</h3><p>Krutarth Thakkar, Parker Conley, Parth Thombre and Aditya Byereddy · CSE 478, Fall 2026. Narrative inspirations: <a href="https://pudding.cool/2026/10/lifeafter/" target="_blank" rel="noopener">The Pudding’s Life after death?</a> and <a href="https://y0uk1.github.io/PacificVis2025/" target="_blank" rel="noopener">The Story of Wagyu</a>. Original site design, illustration and code for this project. Built with <a href="https://d3js.org/" target="_blank" rel="noopener">D3 v7</a> and d3-sankey. Typography: Playfair Display and DM Sans, under the SIL Open Font License.</p><p>Reproduce the dataset with <code>scripts/prepare_data.py</code>. Full processing rules and source checksum are in the repository. <a href="data/aita.json" download>Download the bundled analysis data ↓</a></p>`;}
async function init(){drawHero();const response=await fetch('data/aita.json');if(!response.ok)throw Error('The analysis data could not be loaded.');DATA=await response.json();DATA.cases.sort((a,b)=>CASE_ORDER.indexOf(a.id)-CASE_ORDER.indexOf(b.id));$('#post-count').textContent=fmt(DATA.meta.validPosts);$('#main-legend').innerHTML=V.map(v=>`<div class="legend-item"><i class="legend-swatch" style="background:${COLORS[v]}"></i><div><strong>${v}</strong><small>${LABELS[v]}</small></div></div>`).join('');$('#crowd-finding').innerHTML=`In this archive, <strong>${pct(DATA.counts.NTA/DATA.meta.validPosts)}</strong> of retained posts carry an NTA verdict. Most posters receive the judgment they may have been hoping for.`;$('#age-finding').innerHTML=`We extracted a clear first-person age from <strong>${fmt(DATA.meta.agePosts)}</strong> posts. Plotting them reveals who is represented—and how little evidence there is at some ages.`;$('#age-coverage').textContent=`${pct(DATA.meta.agePosts/DATA.meta.validPosts)} of retained posts meet our age-extraction rules. This is a subset, not the whole courtroom.`;const sorted=[...DATA.topics].filter(t=>total(t.counts)>=1000).sort((a,b)=>fault(b.counts)-fault(a.counts));$('#topic-finding').innerHTML=`Among topics with at least 1,000 posts, <strong>${escapeHTML(sorted[0].name.toLowerCase())}</strong> has the highest poster-blame share: <strong>${pct(fault(sorted[0].counts))}</strong> received YTA or ESH.`;for(let t of DATA.topics){const o=document.createElement('option');o.value=t.name;o.textContent=t.name;$('#topic-filter').append(o)}showCase();renderStory(0);renderExplore();initMethods();$('#skip-case').onclick=()=>revealCase(null);$('#next-case').onclick=()=>{currentCase=(currentCase+1)%DATA.cases.length;showCase()};$('#topic-filter').onchange=e=>{focusTopic=e.target.value;renderExplore()};$('#reset-explore').onclick=()=>{focusTopic='All';wordMode='blame';$('#topic-filter').value='All';renderExplore()};$$('[data-tab]').forEach((b,i)=>{b.onclick=()=>{activeTab=b.dataset.tab;renderExplore()};b.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const j=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;const tab=$$('[data-tab]')[j];tab.click();tab.focus()}}});$('#story-prev').onclick=()=>goStory(storyIndex-1);$('#story-next').onclick=()=>goStory(storyIndex+1);initStoryScroll();const dialog=$('#method-dialog');$$('[data-open-method]').forEach(b=>b.onclick=()=>dialog.showModal());$('#close-method').onclick=$('#close-method-bottom').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});$('#download-data').onclick=()=>{if(!exportRows.length)return;const rows=exportRows.map(r=>({...r,counts:undefined}));const keys=Object.keys(rows[0]).filter(k=>k!=='counts');const csv=[keys.join(','),...rows.map(r=>keys.map(k=>'"'+String(r[k]??'').replaceAll('"','""')+'"').join(','))].join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`moral-courtroom-${activeTab}-${focusTopic.toLowerCase().replaceAll(' ','-')}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};window.addEventListener('scroll',()=>{const max=document.documentElement.scrollHeight-innerHeight;$('.reading-progress').style.width=(max?scrollY/max*100:0)+'%';hideTip()},{passive:true});}
// One geometry-based controller owns the chapter. Observer callback batches can
// omit the current section, so they must not be used to rank visible chapters.
let storyFrame=0, storyCandidate=null, storyCandidateTimer=0;
let storyNavigationLock=false, storyNavigationTimer=0;
function storyAnchor() {
  if(innerWidth>760)return innerHeight*.48;
  const bottom=$('.sticky-chart').getBoundingClientRect().bottom;
  return Math.min(innerHeight*.86,Math.max(innerHeight*.6,bottom+55));
}
function clearStoryCandidate() {
  clearTimeout(storyCandidateTimer);
  storyCandidate=null;
}
function updateStoryFromScroll() {
  storyFrame=0;
  if(storyNavigationLock)return;
  const steps=$$('.story-step');
  const anchor=storyAnchor();
  let next=0;
  steps.forEach((step,index)=>{
    if(step.getBoundingClientRect().top<=anchor)next=index;
  });
  // A small dead band prevents touchpad jitter from toggling the same boundary.
  if(next>storyIndex && steps[next].getBoundingClientRect().top>anchor-32)next=storyIndex;
  if(next<storyIndex && steps[storyIndex].getBoundingClientRect().top<anchor+32)next=storyIndex;
  if(next===storyIndex) { clearStoryCandidate(); return; }
  if(next===storyCandidate)return;
  clearStoryCandidate();
  storyCandidate=next;
  storyCandidateTimer=setTimeout(()=>{
    storyCandidate=null;
    if(!storyNavigationLock)renderStory(next);
  },160);
}
function queueStoryScroll() {
  if(!storyFrame)storyFrame=requestAnimationFrame(updateStoryFromScroll);
  if(storyNavigationLock) {
    clearTimeout(storyNavigationTimer);
    storyNavigationTimer=setTimeout(()=>{
      storyNavigationLock=false;
      queueStoryScroll();
    },180);
  }
}
function initStoryScroll() {
  window.addEventListener('scroll',queueStoryScroll,{passive:true});
  window.addEventListener('resize',queueStoryScroll,{passive:true});
  // A reader can interrupt a button-initiated scroll at any time.
  const interrupt=()=>{
    storyNavigationLock=false;
    clearTimeout(storyNavigationTimer);
    queueStoryScroll();
  };
  window.addEventListener('wheel',interrupt,{passive:true});
  window.addEventListener('touchstart',interrupt,{passive:true});
  window.addEventListener('keydown',event=>{
    if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))interrupt();
  });
  queueStoryScroll();
  document.fonts.ready.then(queueStoryScroll);
}
function goStory(i) {
  const next=Math.max(0,Math.min(2,i));
  clearStoryCandidate();
  storyNavigationLock=true;
  renderStory(next);
  const step=$$('.story-step')[next];
  const rect=step.getBoundingClientRect();
  const top=scrollY+rect.top-storyAnchor()+Math.min(180,rect.height*.25);
  window.scrollTo({top,behavior:reducedMotion()?'instant':'smooth'});
  queueStoryScroll();
}

init().catch(e=>{console.error(e);$('#load-error').hidden=false;$('#load-error').textContent=`The court record couldn’t load. Open this folder with VS Code Live Server or run “python3 -m http.server 8000”, then visit http://localhost:8000. ${e.message}`});
