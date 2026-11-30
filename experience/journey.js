/* Original AITA adaptation of Life After's persistent-room / story-beat pattern.
   WebGL is local and dependency-free; D3 supplies scales, aggregation and charts. */
(() => {
'use strict';
const q=s=>document.querySelector(s), root=q('#journey');
const keys=['NTA','YTA','ESH','NAH'];
const palette={NTA:'#9abbab',YTA:'#edaa8c',ESH:'#d3bb79',NAH:'#a59cc8'};
const names={NTA:'Not the asshole',YTA:'You’re the asshole',ESH:'Everyone sucks',NAH:'No assholes here'};
const shortCases=['The houseguest','The Uber ride','The résumé','The borrowed shirt','The coworker','The roommate'];
const sum=c=>keys.reduce((a,k)=>a+(c[k]||0),0), format=n=>n.toLocaleString('en-US');
const percent=n=>d3.format('.1%')(n), blame=c=>((c.YTA||0)+(c.ESH||0))/sum(c);
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
let data, world, step=0, caseIndex=1, choice=null, topic='All', ageMax=85, aerial=false, manualWalk=false, wheel=0;
const answers=new Map();
const chapterNames=['Opening','Your case','The verdict','The crowd','Age','Context','Explore','Adjourned'];
function proportional(counts,n=400){
 const nTotal=sum(counts), rows=keys.map(v=>({v,n:Math.floor((counts[v]||0)/nTotal*n),remainder:(counts[v]||0)/nTotal*n%1}));
 let remaining=n-d3.sum(rows,d=>d.n);
 [...rows].sort((a,b)=>b.remainder-a.remainder).slice(0,remaining).forEach(r=>r.n++);
 return rows.flatMap(r=>Array.from({length:r.n},()=>({verdict:r.v})));
}
function legend(){return `<div class="world-legend">${keys.map(v=>`<span><i style="background:${palette[v]}"></i>${v}</span>`).join('')}</div>`;}
function currentCounts(){
 if(step===4||step===6){const rows=data.ages.filter(d=>d.age<=ageMax);if(topic==='All')return Object.fromEntries(keys.map(v=>[v,d3.sum(rows,d=>d.counts[v]||0)]));const ages=data.ageTopics[topic]||{};return Object.fromEntries(keys.map(v=>[v,d3.sum(Object.entries(ages).filter(([a])=>+a<=ageMax),([,c])=>c[v]||0)]));}
 return topic==='All'?data.counts:data.topics.find(t=>t.name===topic).counts;
}
function setText(kicker,title,copy,note=''){
 q('#beat-kicker').textContent=kicker;q('#beat-title').innerHTML=title;q('#beat-copy').textContent=copy;q('#beat-note').textContent=note;
 const panel=q('.narrator');panel.classList.remove('beat-enter');void panel.offsetWidth;panel.classList.add('beat-enter');panel.scrollTop=0;
 q('#world-status').textContent=chapterNames[step]+'. '+q('#beat-title').textContent;
}
function sourceLink(c){return `<a class="world-source" href="https://www.reddit.com/comments/${c.id}/" target="_blank" rel="noopener">Read the original post ↗</a>`;}
function render(){
 if(step===4)topic='All';q('#beat-interaction').innerHTML='';q('#beat-chart').innerHTML='';q('#world-labels').innerHTML='';q('#person-peek').hidden=true;
 q('#beat-count').textContent=`${String(step+1).padStart(2,'0')} / 08`;q('#beat-back').disabled=step===0;
 document.querySelectorAll('[data-beat]').forEach(b=>{if(+b.dataset.beat===step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
 q('#beat-next').textContent=['Enter the courtroom →','Unseal the verdict →','Meet the whole crowd →','Walk through the ages →','Change the context →','Look for yourself →','One last thought →','Return to the entrance ↻'][step];
 const c=data.cases[caseIndex];let layout='room';
 q('#world-hint').textContent=manualWalk?'W/S TO WALK · A/D TO TURN · ← → CHAPTERS':'SCROLL / ← → CHAPTERS · DRAG TO LOOK';
 q('#world-number').textContent=format(data.meta.validPosts);q('#world-unit').textContent='STORIES. FOUR POSSIBLE VERDICTS.';
 if(step===0){
  setText('PROLOGUE / THE COURT OF PUBLIC OPINION','Everyone has a story.<br><em>Everyone’s a judge.</em>',`A roommate. A wedding. A line crossed. Every day, strangers ask the internet: was I wrong?\n\nThis courtroom holds ${format(data.meta.validPosts)} real stories. Before we look at the crowd, take a seat on the jury.`, 'A visual story from r/AmItheAsshole · about 5 minutes · no sound needed.');
  q('#beat-interaction').innerHTML='<p class="world-help">Move through the story with the buttons, scroll, or arrow keys. Switch to the aerial view to see the whole room.</p>';
 }else if(step===1){
  layout='case';setText('01 / HEAR A REAL CASE',safe(c.title.replace(/^aita:?\s*/i,'')),c.text,'Real archived excerpt. Selected examples are not a random sample. Choose a verdict before opening the record.');
  q('#world-number').textContent='Case '+String(caseIndex+1).padStart(2,'0');q('#world-unit').textContent=c.topic.toUpperCase()+' / RECORD SEALED';
  q('#beat-interaction').innerHTML=`${sourceLink(c)}<div class="case-picks" aria-label="Choose a case">${data.cases.map((_,i)=>`<button data-world-case="${i}" aria-pressed="${i===caseIndex}">${shortCases[i]}</button>`).join('')}</div><div class="world-votes" role="group" aria-label="Your verdict">${keys.map(v=>`<button data-world-vote="${v}" aria-pressed="${v===choice}"><strong>${v}</strong>${names[v]}</button>`).join('')}</div>`;
  root.querySelectorAll('[data-world-case]').forEach(b=>b.onclick=()=>openCase(+b.dataset.worldCase));
  root.querySelectorAll('[data-world-vote]').forEach(b=>b.onclick=()=>{choice=b.dataset.worldVote;answers.set(c.id,choice);go(2)});
 }else if(step===2){
  layout='verdict';
  setText('02 / THE RECORD IS OPEN',choice===c.verdict?'You and the crowd<br><em>found common ground.</em>':choice?'Same story.<br><em>A different judgment.</em>':'The crowd has<br><em>made its call.</em>',`The archive records ${c.verdict}: ${names[c.verdict].toLowerCase()}. ${choice?`You chose ${choice}.`:'You left this case to the crowd.'}\n\nBut a verdict label tells us where a post landed. It doesn’t tell us how close the vote was.`, 'The scale compares verdict categories. Tilt is fixed, not a vote margin. Reddit score measures attention, not juror votes.');
  q('#world-number').textContent=c.verdict;q('#world-unit').textContent=names[c.verdict].toUpperCase();
  q('#beat-interaction').innerHTML=`<div class="world-verdict">YOUR CALL <strong>${choice||'No vote'}</strong> &nbsp; / &nbsp; ARCHIVE <strong>${c.verdict}</strong><br>${answers.size} case${answers.size===1?'':'s'} judged · ${Array.from(answers).filter(([id,v])=>data.cases.find(x=>x.id===id).verdict===v).length} matched the archive</div>${sourceLink(c)}<div class="case-picks"><button id="world-another">Hear another case ↻</button></div>`;
  q('#world-another').onclick=()=>openCase((caseIndex+1)%data.cases.length);
  stackedChart(data.topics.find(t=>t.name===c.topic).counts,`${c.topic}: all retained posts`);
 }else if(step===3){
  layout='verdicts';setText('03 / ONE CASE BECOMES A CROWD',`The internet usually<br><em>takes your side.</em>`,`${percent(data.counts.NTA/data.meta.validPosts)} of retained posts carry an NTA label. Watch the crowd find its four corners.\n\nThe largest group says the poster wasn’t wrong. The smaller groups show why “guilty or innocent” misses part of the story.`, '400 proportional figures represent the full archive, rounded by largest remainder. They are units of posts, not individual jurors. Exact counts appear below.');
  q('#world-number').textContent=percent(data.counts.NTA/data.meta.validPosts);q('#world-unit').textContent='OF POSTS WERE LABELED NTA';
  q('#beat-interaction').innerHTML=legend();stackedChart(data.counts,'All 270,441 retained posts');
 }else if(step===4){
  layout='age';const young=data.ages.filter(a=>a.age>=18&&a.age<=26).reduce((s,a)=>s+sum(a.counts),0);
  setText('04 / A SMALLER WINDOW',`Whose stories<br><em>fill the room?</em>`,`${format(data.meta.agePosts)} posts contain an age we could extract. Among these, ${percent(young/data.meta.agePosts)} report ages 18–26.\n\nThe crowd stretches into an age distribution. Move the age limit to see which stories remain.`, `The room now shows 400 real records from the seeded age sample, not the full archive. Age coverage: ${percent(data.meta.agePosts/data.meta.validPosts)}. Age is text-extracted and unverified; older ages have fewer records.`);
  q('#world-number').textContent=format(data.meta.agePosts);q('#world-unit').textContent='POSTS WITH AN EXTRACTED AGE';filterControls(false);ageChart();
 }else if(step===5){
  layout='topics';const rank=[...data.topics].filter(t=>sum(t.counts)>=1000).sort((a,b)=>blame(b.counts)-blame(a.counts));
  setText('05 / THE CONTEXT CHANGES',`Different conflicts.<br><em>Different patterns.</em>`,`${rank[0].name} has the highest share of YTA or ESH among topics with at least 1,000 posts: ${percent(blame(rank[0].counts))}.\n\nPick a topic. The room regroups into its verdicts. Do the stories we bring help shape the answer we get?`, 'Each topic is assigned by keyword rules, not human review. These are descriptive associations; they do not establish what caused a verdict.');
  filterControls(true);stackedChart(currentCounts(),topic==='All'?'All topics':topic);q('#world-number').textContent=percent(blame(currentCounts()));q('#world-unit').textContent='YTA + ESH / '+topic.toUpperCase();
 }else if(step===6){
  layout='age';setText('06 / YOUR TURN TO EXPLORE',`A room full of stories.<br><em>Choose your lens.</em>`,`Filter by topic and age. Inspect a figure to read its extracted age, topic and recorded verdict.\n\nOr enter the evidence room below for flows, heatmaps, vocabulary, tables and downloads.`, 'Each visible figure is one sampled age record. Statistics use all matching aggregate records. No age slider simulates what would happen to the same person at another age.');
  filterControls(true,true);stackedChart(currentCounts(),`Age ≤ ${ageMax} · ${topic}`);q('#world-number').textContent=format(sum(currentCounts()));q('#world-unit').textContent='MATCHING POSTS IN THE AGE SUBSET';
  q('#beat-interaction').insertAdjacentHTML('beforeend','<a href="#explore" class="world-link">Open the evidence room ↗</a>');
 }else{
  layout='room';setText('EPILOGUE / COURT ADJOURNED',`A verdict ends a post.<br><em>Not the whole story.</em>`,`These are one-sided accounts, judged by a self-selected crowd. They describe this archive, not universal morality.\n\nPerhaps the question to take away isn’t “Who was wrong?” It’s “What made us so sure?”`, 'CSE 478 · Parth Thombre, Krutarth Thakkar, Aditya Byereddy, Parker Conley. Inspired by The Pudding’s Life After.');
  q('#beat-interaction').innerHTML='<a href="#explore" class="world-link">Keep asking questions ↗</a><p class="world-help"><a href="https://huggingface.co/datasets/OsamaBsher/AITA-Reddit-Dataset" target="_blank" rel="noopener">Dataset & provenance ↗</a></p>';
 }
 root.dataset.chapter=String(step);world?.setLayout(layout);world?.setView(aerial,step,manualWalk);drawMini();
}
function openCase(i){caseIndex=i;choice=answers.get(data.cases[i].id)||null;go(1)}
function go(n){if(n<0||n>7)return;if(n===1&&step!==1)choice=answers.get(data.cases[caseIndex].id)||null;step=n;render()}
function filterControls(withTopic,withAge=false){
 q('#beat-interaction').innerHTML=`<div class="world-filter">${withTopic?`<label>CONFLICT TOPIC<select id="world-topic"><option value="All">All topics</option>${data.topics.map(t=>`<option${t.name===topic?' selected':''}>${safe(t.name)}</option>`).join('')}</select></label>`:''}${!withTopic||withAge?`<label for="world-age">SHOW AGES 13 TO <output id="world-age-value">${ageMax}</output><input id="world-age" type="range" min="13" max="85" value="${ageMax}"></label>`:''}</div>${legend()}`;
 if(q('#world-topic'))q('#world-topic').onchange=e=>{topic=e.target.value;render();};
 if(q('#world-age'))q('#world-age').oninput=e=>{ageMax=+e.target.value;q('#world-age-value').textContent=ageMax;world?.setLayout('age');drawMini();if(step===4)ageChart();else{stackedChart(currentCounts(),`Age ≤ ${ageMax} · ${topic}`);q('#world-number').textContent=format(sum(currentCounts()))}};
}
function stackedChart(counts,caption){
 const n=sum(counts), svg=d3.select('#beat-chart').html('').append('svg').attr('viewBox','0 0 380 94').attr('role','img').attr('aria-label',`${caption}. ${keys.map(v=>`${v}: ${counts[v]||0} posts`).join('; ')}`);
 svg.append('text').attr('x',0).attr('y',10).attr('fill','#b6a9b7').attr('font-size',9).text(`${caption} · n = ${format(n)}`);
 let x=0;keys.forEach(v=>{const w=n?(counts[v]||0)/n*380:0;svg.append('rect').attr('x',x).attr('y',24).attr('width',w).attr('height',9).attr('fill',palette[v]);x+=w});
 keys.forEach((v,i)=>{svg.append('text').attr('x',i*96).attr('y',55).attr('fill',palette[v]).attr('font-size',10).text(`${v} ${n?percent((counts[v]||0)/n):'—'}`);svg.append('text').attr('x',i*96).attr('y',72).attr('fill','#b6a9b7').attr('font-size',9).text(format(counts[v]||0))});
 if(!n)svg.append('text').attr('y',90).attr('fill','#edb896').attr('font-size',10).text('No matching posts. Try a wider age range.');
}
function ageChart(){
 const svg=d3.select('#beat-chart').html('').append('svg').attr('viewBox','0 0 380 96').attr('role','img').attr('aria-label','Extracted-age distribution, with the selected upper age highlighted. Counts use the full age subset.');
 const x=d3.scaleLinear().domain([13,85]).range([3,375]), y=d3.scaleLinear().domain([0,d3.max(data.ages,d=>sum(d.counts))]).range([74,14]);
 svg.selectAll('rect').data(data.ages).join('rect').attr('x',d=>x(d.age)).attr('y',d=>y(sum(d.counts))).attr('width',3).attr('height',d=>74-y(sum(d.counts))).attr('fill',d=>d.age<=ageMax?'#edb896':'#61516b');
 [13,25,40,60,85].forEach(a=>svg.append('text').attr('x',x(a)).attr('y',91).attr('text-anchor','middle').attr('fill','#b6a9b7').attr('font-size',9).text(a));
 svg.append('text').attr('y',8).attr('fill','#b6a9b7').attr('font-size',9).text(`${format(sum(currentCounts()))} posts · age ≤ ${ageMax}`);
}
function drawMini(){
 const svg=d3.select('#mini-room').html('');svg.append('rect').attr('x',8).attr('y',8).attr('width',164).attr('height',94).attr('rx',2).attr('fill','#302638').attr('stroke','#786281');
 if(world)svg.selectAll('circle.mark').data(world.points.filter((_,i)=>i%4===0)).join('circle').attr('class','mark').attr('cx',p=>90+p.tx*3.6).attr('cy',p=>56+p.tz*2.8).attr('r',1.3).attr('fill',p=>p.hidden?'#493b51':palette[p.verdict]);
 svg.append('path').attr('d',aerial?'M83 50h14v12H83Z':'M87 95l3-7 3 7Z').attr('fill','#edb896');
}

/* Tiny instanced WebGL renderer. World-space figures keep their identities while
   destinations change. The age chapter explicitly changes to the age sample. */
function createWorld(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'low-power'});
 const inst=gl?.getExtension('ANGLE_instanced_arrays');if(!gl||!inst)throw Error('WebGL instancing unavailable');
 const vertex=`attribute vec3 aPosition,aNormal,iOffset,iScale,iColor;attribute vec2 iAngle;uniform mat4 uVP;uniform float uShift;varying vec3 vColor;varying float vFog;void main(){float c=cos(iAngle.x),s=sin(iAngle.x),cz=cos(iAngle.y),sz=sin(iAngle.y);vec3 p=aPosition*iScale;vec3 n=aNormal;p.xy=mat2(cz,sz,-sz,cz)*p.xy;n.xy=mat2(cz,sz,-sz,cz)*n.xy;p.xz=mat2(c,s,-s,c)*p.xz;n.xz=mat2(c,s,-s,c)*n.xz;p+=iOffset;float light=.52+.48*max(dot(normalize(n),normalize(vec3(-.4,.85,.5))),0.);vColor=iColor*light;vec4 clip=uVP*vec4(p,1.);clip.x+=uShift*clip.w;gl_Position=clip;vFog=clamp((clip.w-25.)/100.,0.,.6);}`;
 const fragment=`precision mediump float;varying vec3 vColor;varying float vFog;void main(){gl_FragColor=vec4(mix(vColor,vec3(.13,.106,.165),vFog),1.);}`;
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Could not link the room shaders');gl.useProgram(program);
 const verts=[];const faces=[[[1,0,0],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],[.5,-.5,.5]],[[-1,0,0],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5],[-.5,-.5,-.5]],[[0,1,0],[-.5,.5,-.5],[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5]],[[0,-1,0],[-.5,-.5,.5],[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5]],[[0,0,1],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5],[-.5,-.5,.5]],[[0,0,-1],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5],[.5,-.5,-.5]]];
 faces.forEach(([n,...v])=>[0,1,2,0,2,3].forEach(i=>verts.push(...v[i],...n)));
 const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
 function attr(name,size,stride,offset,divisor){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,stride,offset);inst.vertexAttribDivisorANGLE(loc,divisor)}
 attr('aPosition',3,24,0,0);attr('aNormal',3,24,12,0);
 const ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ib);attr('iOffset',3,44,0,1);attr('iScale',3,44,12,1);attr('iColor',3,44,24,1);attr('iAngle',2,44,36,1);
 const vpLoc=gl.getUniformLocation(program,'uVP'),shiftLoc=gl.getUniformLocation(program,'uShift');
 gl.enable(gl.DEPTH_TEST);gl.clearColor(.13,.106,.165,1);
 const rand=d3.randomLcg(.478), points=proportional(data.counts).map((d,i)=>({...d,x:(rand()-.5)*32,z:(rand()-.5)*20,tx:0,tz:0,seed:rand()*6.28,height:.85+rand()*.3,hidden:false,alpha:1,index:i}));
 let walking=false,layout='room',camera=[16,13,30],eye=[16,13,30],look=[0,0,0],target=[0,0,0],yaw=0,zoom=0,frame=0,visible=true,wasVisible=false,lastTime=0,matrix,labels=[],selected=-1,hovered=-1;
 const batch=new Float32Array(11*6000);let used=0;
 function box(x,y,z,sx,sy,sz,color,ry=0,rz=0){batch.set([x,y,z,sx,sy,sz,...color,ry,rz],used);used+=11}
 const caseFigures=data.cases.map((c,i)=>({x:-10+i*4,z:12.8,index:i}));
 const colors=Object.fromEntries(Object.entries(palette).map(([v,c])=>[v,rgb(c)]));const stone=rgb('#493c52'),floor=rgb('#382e40'),wood=rgb('#68505d'),trim=rgb('#b49592'),skin=rgb('#d9b29c'),dark=rgb('#312b3b');
 const subtract=(a,b)=>a.map((v,i)=>v-b[i]),normalize=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 function matrices(){
  const rect=canvas.getBoundingClientRect(),aspect=rect.width/rect.height,f=1/Math.tan(Math.PI/6),near=.1,far=180;
  const z=normalize(subtract(eye,look)),x=normalize(cross([0,1,0],z)),y=cross(z,x);
  const view=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];
  const projection=[f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0],m=new Float32Array(16);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)m[c*4+r]+=projection[k*4+r]*view[c*4+k];return m;
 }
 function project(x,y,z){if(!matrix)return null;const v=[x,y,z,1],r=[0,0,0,0];for(let row=0;row<4;row++)for(let k=0;k<4;k++)r[row]+=matrix[k*4+row]*v[k];if(r[3]<=0)return null;return {x:(r[0]/r[3]+(innerWidth<=760?0:.36)+1)/2*canvas.clientWidth,y:(1-r[1]/r[3])/2*canvas.clientHeight,depth:r[3]};}
 function setLabels(list){labels=list;q('#world-labels').innerHTML=list.map((l,i)=>`<div class="room-label" id="room-label-${i}"><strong>${safe(l.title)}</strong>${safe(l.sub||'')}<small>${safe(l.small||'')}</small></div>`).join('')}
 function setLayout(next){layout=next;selected=-1;
  const all=proportional((next==='topics')?currentCounts():data.counts);const offsets={NTA:0,YTA:0,ESH:0,NAH:0};
  points.forEach((p,i)=>{
   p.hidden=false;let d=all[i];p.verdict=d.verdict;p.age=null;p.topic=null;
   if(next==='age'){
    // Uniform deterministic 400-of-1600 selection across the seeded reservoir.
    d=data.sample[i*4];p.verdict=d.verdict;p.age=d.age;p.topic=d.topic;p.hidden=d.age>ageMax||(topic!=='All'&&d.topic!==topic);
    p.tx=(d.age-13)/72*36-18;p.tz=(i%17-8)*.67+(keys.indexOf(d.verdict)-1.5)*.07;
   }else if(next==='verdicts'||next==='topics'){
    const v=keys.indexOf(p.verdict),j=offsets[p.verdict]++;const cols=next==='topics'?Math.max(4,Math.ceil(Math.sqrt(sum(currentCounts())?all.filter(d=>d.verdict===p.verdict).length:1)*1.5)):Math.max(4,Math.ceil(Math.sqrt(all.filter(d=>d.verdict===p.verdict).length)*1.4));
    p.tx=(v%2?10:-10)+(j%cols-(cols-1)/2)*.65;p.tz=(v<2?-4:6)+Math.floor(j/cols)*.65;
   }else{
    const ring=Math.floor(i/55),j=i%55,a=(j/54)*Math.PI*1.55+.23*Math.PI;
    p.tx=Math.cos(a)*(8+ring*1.5);p.tz=Math.sin(a)*(6+ring*1.05)-2;
    if(next==='case'||next==='verdict'){p.tx*=1.2;p.tz-=5;p.hidden=i>120;}
   }
  });
  if(next==='verdicts'||next==='topics')setLabels(keys.map((v,i)=>({x:i%2?10:-10,z:i<2?-7.5:4,title:v,sub:percent(((next==='topics'?currentCounts():data.counts)[v]||0)/sum(next==='topics'?currentCounts():data.counts)),small:names[v]})));
  else if(next==='age')setLabels([13,25,40,60,85].map(a=>({x:(a-13)/72*36-18,z:8,title:String(a),sub:'YEARS OLD'})));
  else if(next==='room')setLabels(caseFigures.map((p,i)=>({x:p.x,y:2.8,z:p.z,title:String(i+1).padStart(2,'0'),sub:shortCases[i]})));else setLabels([]);
  root.dataset.layout=next;
 }
 function setView(top,s,walk=false){root.dataset.view=top?'aerial':walk?'walk':'cinematic';yaw=0;zoom=0;walking=walk&&!top;if(walking){camera=[0,3.1,22];target=[0,1,-12]}else if(top){camera=[0,49,29];target=[0,0,0]}else if(s===0||s===7){camera=[17,15,31];target=[0,0,0]}else if(s===1||s===2){camera=[9,7,23];target=[0,1,3]}else if(s===4||s===6){camera=[0,22,37];target=[0,0,0]}else{camera=[3,30,41];target=[0,0,1]}}
 function character(x,z,h,color,phase,moving=0,bright=false){
  const y=.02,body=bright?color:color,angle=Math.sin(phase)*.38*moving;
  box(x,y+.85*h,z,.48*h,.7*h,.29*h,body,0,.025*Math.sin(phase/2));
  box(x,y+1.47*h,z,.32*h,.38*h,.32*h,skin,Math.sin(phase/3)*.15);
  box(x-.15*h,y+.32*h,z,.17*h,.65*h,.19*h,dark,0,angle);box(x+.15*h,y+.32*h,z,.17*h,.65*h,.19*h,dark,0,-angle);
  box(x-.34*h,y+.83*h,z,.16*h,.66*h,.19*h,body,0,-.09-angle);box(x+.34*h,y+.83*h,z,.16*h,.66*h,.19*h,body,0,.09+angle);
  box(x,.005,z,.8*h,.015,.55*h,rgb('#2d2535'));
 }
 function room(t){
  box(0,-.35,0,46,.65,34,floor);box(0,-.08,1,3,.07,29,rgb('#68505d'));
  for(let i=-5;i<=5;i++){box(i*4,.002,0,.025,.015,33,rgb('#55435c'));box(0,.002,i*3,45,.015,.025,rgb('#55435c'))}
  box(0,.7,-12,19,1.4,4,stone);box(0,1.8,-13,11,1,1.3,wood);box(0,2.3,-13,12,.15,1.8,trim);
  box(0,3,-16,46,6,.5,stone);box(0,6.2,-16,46,.25,.7,trim);
  for(const x of [-22,22])for(const z of [-13,-5,3,11]){box(x,3,z,.85,6,.85,wood);box(x,6,z,1.2,.2,1.2,trim);box(x,.1,z,1.3,.2,1.3,trim)}
  for(let i=0;i<5;i++){box(-21,1.1,-10+i*5,.12,2,1.3,rgb('#e3b798'));box(21,1.1,-10+i*5,.12,2,1.3,rgb('#e3b798'))}
  if(layout==='room'){caseFigures.forEach((p,i)=>{box(p.x,.08,p.z,1.5,.16,1.5,wood);character(p.x,p.z,1.2,rgb('#edb896'),t+i,0,true)});}
  if(layout==='room')for(const s of [-1,1])for(let i=0;i<4;i++)box(s*12,.4,-6+i*3,8,.7,.55,wood);
  if(layout==='case'||layout==='verdict'){
   box(0,.15,6,4,.3,3,wood);box(0,.33,6,4.2,.1,3.2,trim);character(0,6,1.4,palette[data.cases[caseIndex].verdict]&&rgb('#edb896'),t*.7,0,true);
   // A fixed-angle physical glyph; the text states the scale's categorical meaning.
   if(layout==='verdict'){
    const v=data.cases[caseIndex].verdict,tilt=v==='NTA'?.17:v==='YTA'?-.17:0;box(0,1.5,10,.22,3,.22,trim);box(0,3,10,5,.13,.13,trim,0,tilt);
    for(const side of [-1,1]){const x=side*2.1,y=3+side*2.1*Math.sin(tilt);box(x,y-.45,10,.04,.9,.04,trim);box(x,y-.93,10,1.2,.13,1,colors[side<0?'NTA':'YTA'])}
    box(choice==='NTA'?-2.1:choice==='YTA'?2.1:0,3.5,10,.35,.35,.35,rgb('#edb896'),t*.3);
   }
  }
 }
 function draw(now){frame=requestAnimationFrame(draw);if(!visible||document.hidden)return;if(!reduced()&&now-lastTime<32)return;const dt=Math.min(.1,(now-lastTime)/1000||.032);lastTime=now;
  const r=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.6),w=Math.round(r.width*ratio),h=Math.round(r.height*ratio);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
  const ease=reduced()?1:1-Math.exp(-dt*3);const cx=walking?camera[0]:camera[0]*Math.cos(yaw)+camera[2]*Math.sin(yaw),cz=walking?camera[2]:camera[2]*Math.cos(yaw)-camera[0]*Math.sin(yaw);
  if(walking)target=[camera[0]+Math.sin(yaw)*15,2.5,camera[2]-Math.cos(yaw)*15];
  [cx*(1+zoom),camera[1]*(1+zoom),cz*(1+zoom)].forEach((v,i)=>eye[i]+=(v-eye[i])*ease);target.forEach((v,i)=>look[i]+=(v-look[i])*ease);
  matrix=matrices();used=0;room(reduced()?0:now/1000);
  points.forEach((p,i)=>{const dx=p.tx-p.x,dz=p.tz-p.z,motion=Math.min(1,Math.hypot(dx,dz));p.x+=dx*(reduced()?1:1-Math.exp(-dt*(2.2+(i%8)*.11)));p.z+=dz*(reduced()?1:1-Math.exp(-dt*(2.2+(i%8)*.11)));p.alpha+=((p.hidden?0:1)-p.alpha)*ease;if(p.alpha<.03)return;let col=colors[p.verdict];if(i===hovered||i===selected)col=[1,.86,.7];character(p.x,p.z,p.height*p.alpha,col,reduced()?0:now/360+p.seed,motion,i===hovered)});
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(vpLoc,false,matrix);gl.uniform1f(shiftLoc,innerWidth<=760?0:.36);gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,batch.subarray(0,used),gl.DYNAMIC_DRAW);inst.drawArraysInstancedANGLE(gl.TRIANGLES,0,36,used/11);
  labels.forEach((l,i)=>{const el=q('#room-label-'+i),p=project(l.x,l.y||.1,l.z);if(!el)return;el.hidden=!p;if(p){el.style.left=p.x+'px';el.style.top=p.y+'px'}});
  root.dataset.rendered='true';
 }
 let drag=null,dragDistance=0;
 canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};dragDistance=0;canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{
  const rect=canvas.getBoundingClientRect(),mx=e.clientX-rect.left,my=e.clientY-rect.top;
  if(drag){const delta=e.clientX-drag.x;dragDistance+=Math.abs(delta);yaw+=delta*.004;drag.x=e.clientX;drag.y=e.clientY;return}
  let best=null,dist=30,caseHit=null;
  points.forEach((p,i)=>{if(p.hidden)return;const s=project(p.x,1.1,p.z);if(!s)return;const d=Math.hypot(mx-s.x,my-s.y);if(d<dist){best=i;dist=d}});hovered=best??-1;
  if(layout==='room')caseFigures.forEach(p=>{const s=project(p.x,1.5,p.z);if(s&&Math.hypot(mx-s.x,my-s.y)<35)caseHit=p.index});
  const peek=q('#person-peek');
  if(best===null&&caseHit===null){peek.hidden=true;canvas.style.cursor='grab';return}
  if(caseHit!==null)peek.innerHTML=`<strong>${shortCases[caseHit]}</strong><br>${safe(data.cases[caseHit].title)}<br>Click to hear this real case.`;
  else {const p=points[best];peek.innerHTML=p.age?`<strong>Age ${p.age} · ${safe(p.topic)}</strong><br>${p.verdict}: ${names[p.verdict]}<br>One sampled post; identifying text is not retained.`:`<strong>${p.verdict}: ${names[p.verdict]}</strong><br>Proportional archive unit, not one identifiable person.<br>Click to open a real case.`;}
  peek.hidden=false;peek.style.left=Math.min(rect.width-250,Math.max(10,mx+15))+'px';peek.style.top=Math.max(95,Math.min(rect.height-150,my-70))+'px';canvas.style.cursor='pointer';
 });
 canvas.addEventListener('pointerup',e=>{const r=canvas.getBoundingClientRect();let caseHit=null;if(dragDistance<6&&layout==='room')caseFigures.forEach(p=>{const s=project(p.x,1.5,p.z);if(s&&Math.hypot(e.clientX-r.left-s.x,e.clientY-r.top-s.y)<45)caseHit=p.index});if(caseHit!==null){openCase(caseHit)}else if(dragDistance<6&&hovered>=0){selected=hovered;if(!points[hovered].age){const v=points[hovered].verdict;const index=data.cases.findIndex(c=>c.verdict===v);openCase(index<0?0:index)}}drag=null;canvas.releasePointerCapture(e.pointerId)});
 canvas.addEventListener('pointerleave',()=>{hovered=-1;q('#person-peek').hidden=true});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);fallback('The 3D context was interrupted. Reload to restore it; all narrative and evidence controls remain available.')});
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible&&!wasVisible)lastTime=0;wasVisible=visible},{threshold:0});observer.observe(root);
 setLayout('room');setView(false,0);frame=requestAnimationFrame(draw);
 return {points,setLayout,setView,nudge:(x,z)=>{yaw+=x;if(walking){camera[0]=Math.max(-19,Math.min(19,camera[0]+Math.sin(yaw)*z*30));camera[2]=Math.max(-10,Math.min(23,camera[2]+Math.cos(yaw)*z*30))}else zoom=Math.max(-.65,Math.min(.5,zoom+z))},get debug(){return {eye,layout,instances:used/11}}};
}
function fallback(message='Your browser cannot render the 3D room. You can still follow the story and interact with all the evidence.'){
 let panel=q('.world-fallback');if(!panel){panel=document.createElement('div');panel.className='world-fallback';root.append(panel)}panel.textContent=message;
 const svg=d3.select(panel).append('svg').attr('viewBox','0 0 400 200').attr('role','img').attr('aria-label','Proportional verdict crowd');svg.selectAll('circle').data(proportional(data.counts,200)).join('circle').attr('cx',(_,i)=>10+i%25*15).attr('cy',(_,i)=>18+Math.floor(i/25)*20).attr('r',4).attr('fill',d=>palette[d.verdict]);root.dataset.fallback='true';
}
async function init(){
 const response=await fetch('data/aita.json');if(!response.ok)throw Error('Could not load the AITA dataset');data=await response.json();
 q('.world-chapters').innerHTML=chapterNames.map((name,i)=>`<button data-beat="${i}" aria-label="Chapter ${i+1}: ${name}" title="${name}">${String(i+1).padStart(2,'0')}</button>`).join('');
 root.querySelectorAll('[data-beat]').forEach(b=>b.onclick=()=>go(+b.dataset.beat));
 try{world=createWorld(q('#world'))}catch(e){console.info('Using the accessible courtroom fallback:',e.message);fallback()}
 q('#beat-back').onclick=()=>go(step-1);q('#beat-next').onclick=()=>go(step===7?0:step+1);
 q('#view-mode').onclick=()=>{aerial=!aerial;manualWalk=!aerial;q('#view-mode').setAttribute('aria-pressed',String(aerial));q('#view-mode').textContent=aerial?'↘ Walk view':'↗ Aerial view';world?.setView(aerial,step,manualWalk);q('#world-hint').textContent=manualWalk?'W/S TO WALK · A/D TO TURN · ← → CHAPTERS':'SCROLL / ← → CHAPTERS · DRAG TO LOOK';drawMini()};
 let lastWheel=0;root.addEventListener('wheel',e=>{
  // Native page scroll remains available at both ends, and inside the case text.
  if(e.ctrlKey||e.target.closest('.narrator,button,a,select,input'))return;
  if((step===7&&e.deltaY>0)||(step===0&&e.deltaY<0))return;
  e.preventDefault();const now=performance.now();if(now-lastWheel<1000)return;wheel+=e.deltaY;if(Math.abs(wheel)>90){go(step+(wheel>0?1:-1));wheel=0;lastWheel=now}
 },{passive:false});
 root.addEventListener('keydown',e=>{if(e.target.closest('input,select,button,a')||q('#method-dialog').open)return;if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();go(Math.min(7,step+1))}else if(e.key==='ArrowLeft'){e.preventDefault();go(step-1)}else if(['w','s','a','d','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();world?.nudge(e.key==='a'?-.12:e.key==='d'?.12:0,['w','ArrowUp'].includes(e.key)?-.08:['s','ArrowDown'].includes(e.key)?.08:0)}});
 render();root.dataset.ready='true';
}
init().catch(e=>{q('#beat-copy').textContent=e.message;q('#beat-next').disabled=true;root.dataset.error='true'});
})();
