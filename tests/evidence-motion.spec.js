const {test,expect}=require('@playwright/test');

async function settle(page,index){
 await expect(page.locator('#story-page')).toHaveText(`0${index+1} / 03`);
 await expect(page.locator('#story-chart')).not.toHaveAttribute('data-transitioning','true');
 await expect(page.locator('#story-chart>svg')).toHaveCount(1);
}
async function placeChapter(page,index){
 await page.locator('.story-step').nth(index).evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
 await settle(page,index);
}
async function recordChanges(page){
 await page.evaluate(()=>{
  window.chapterChanges=[];
  window.chapterObserver?.disconnect();
  const host=document.querySelector('#story-chart');
  window.chapterObserver=new MutationObserver(records=>{
   if(records.some(r=>r.attributeName==='data-chapter'))window.chapterChanges.push(Number(host.dataset.chapter));
  });
  window.chapterObserver.observe(host,{attributes:true,attributeFilter:['data-chapter']});
 });
}

test('evidence buttons change once, without the previous chapter returning',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');
 await expect(page.locator('#post-count')).not.toHaveText('—');
 await placeChapter(page,0);
 for(const [selector,target] of [['#story-next',1],['#story-next',2],['#story-prev',1],['#story-prev',0]]){
  await recordChanges(page);
  await page.locator(selector).click();
  await settle(page,target);
  // Observe beyond both the scroll-settle debounce and transition duration.
  await page.waitForTimeout(350);
  expect(await page.evaluate(()=>window.chapterChanges)).toEqual([target]);
 }
 expect(errors).toEqual([]);
});

test('smooth scrolling advances and reverses in order, and boundary jitter is stable',async({page})=>{
 await page.goto('/');
 await expect(page.locator('#post-count')).not.toHaveText('—');
 await placeChapter(page,0);
 await recordChanges(page);
 for(const i of [1,2]){
  await page.locator('.story-step').nth(i).evaluate(node=>node.scrollIntoView({block:'center',behavior:'smooth'}));
  await settle(page,i);
 }
 expect(await page.evaluate(()=>window.chapterChanges)).toEqual([1,2]);
 await recordChanges(page);
 for(const i of [1,0]){
  await page.locator('.story-step').nth(i).evaluate(node=>node.scrollIntoView({block:'center',behavior:'smooth'}));
  await settle(page,i);
 }
 expect(await page.evaluate(()=>window.chapterChanges)).toEqual([1,0]);
 // Find the actual chapter boundary, then hold small touchpad movements around it.
 await page.evaluate(()=>{
  const step=document.querySelectorAll('.story-step')[1];
  const chart=document.querySelector('.sticky-chart').getBoundingClientRect();
  const anchor=innerWidth>760?innerHeight*.48:Math.min(innerHeight*.86,Math.max(innerHeight*.6,chart.bottom+55));
  window.jitterBoundary=scrollY+step.getBoundingClientRect().top-anchor;
  window.scrollTo({top:window.jitterBoundary-60,behavior:'instant'});
 });
 await settle(page,0);
 await recordChanges(page);
 for(const offset of [-8,8,-5,5,-9,9]){
  await page.evaluate(y=>window.scrollTo({top:window.jitterBoundary+y,behavior:'instant'}),offset);
  await page.waitForTimeout(190);
 }
 expect(await page.evaluate(()=>window.chapterChanges)).toEqual([]);
});

test('reduced motion switches cleanly without chart animation',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/');
 await expect(page.locator('#post-count')).not.toHaveText('—');
 await placeChapter(page,0);
 await page.locator('#story-next').click();
 await settle(page,1);
 expect(await page.locator('#story-chart').evaluate(node=>node.getAnimations({subtree:true}).length)).toBe(0);
});

test('the final flow chart stays pinned through a full reading interval',async({page},testInfo)=>{
 await page.goto('/');
 await expect(page.locator('#post-count')).not.toHaveText('—');
 await page.evaluate(()=>{
  const step=document.querySelectorAll('.story-step')[2];
  // Enter the last chapter before spending additional scroll distance reading it.
  const anchor=innerWidth>760?innerHeight*.48:innerHeight*.7;
  window.finalChapterStart=scrollY+step.getBoundingClientRect().top-anchor+100;
  window.scrollTo({top:window.finalChapterStart,behavior:'instant'});
 });
 await settle(page,2);
 const initial=await page.locator('.sticky-chart').boundingBox();
 for(const fraction of [.25,.5,.75]){
  await page.evaluate(f=>window.scrollTo({top:window.finalChapterStart+innerHeight*f,behavior:'instant'}),fraction);
  await expect.poll(async()=>{
   const rect=await page.locator('.sticky-chart').boundingBox();
   return Math.abs(rect.y-initial.y);
  }).toBeLessThan(2);
  await expect(page.locator('#story-page')).toHaveText('03 / 03');
  const chart=await page.locator('#story-chart').boundingBox();
  expect(chart.y).toBeGreaterThanOrEqual(60);
  expect(chart.y+chart.height).toBeLessThan(page.viewportSize().height);
 }
 await page.screenshot({path:`tmp/${testInfo.project.name}-final-evidence-hold.png`});
 // Ordinary scrolling can still leave the evidence and reach exploration.
 await page.locator('#explore').evaluate(node=>node.scrollIntoView({block:'start',behavior:'instant'}));
 const exited=await page.locator('.sticky-chart').boundingBox();
 expect(exited.y+exited.height).toBeLessThan(100);
 await expect(page.locator('#explore-title')).toBeInViewport();
});
