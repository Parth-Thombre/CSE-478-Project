const {test,expect}=require('@playwright/test');

test('explore animations finish with exact values after rapid topic changes',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');
 await expect(page.locator('#post-count')).not.toHaveText('—');
 await page.locator('.explore-grid').scrollIntoViewIfNeeded();
 const data=await page.request.get('/data/aita.json').then(r=>r.json());
 const total=c=>Object.values(c).reduce((a,b)=>a+b,0);
 const topic=data.topics.find(t=>t.name==='Roommates');
 const counter=page.locator('[data-motion-key="selection-total"]');
 await expect(counter).toHaveText(data.meta.validPosts.toLocaleString('en-US'));
 await page.locator('#topic-filter').selectOption('Weddings');
 await page.waitForTimeout(120);
 await page.locator('#topic-filter').selectOption('Money');
 await page.waitForTimeout(120);
 await page.locator('#topic-filter').selectOption('Roommates');
 await expect(counter).toHaveText(total(topic.counts).toLocaleString('en-US'));
 for(const v of ['NTA','YTA','ESH','NAH']){
  await expect.poll(async()=>Number(await page.locator(`[data-motion-key="selection-${v}"]`).getAttribute('width')))
   .toBeCloseTo(408*(topic.counts[v]||0)/total(topic.counts),3);
 }
 await page.locator('#tab-age').click();
 const ages=Object.values(data.ageTopics.Roommates).reduce((sum,c)=>sum+total(c),0);
 await expect(counter).toHaveText(ages.toLocaleString('en-US'));
 await page.locator('#tab-language').click();
 await page.locator('[data-word-mode="support"]').click();
 await page.locator('[data-word-mode="common"]').click();
 await expect(page.locator('#viz-one circle')).toHaveCount(10);
 await expect.poll(()=>page.locator('.explore-grid').evaluate(node=>
  Array.from(node.querySelectorAll('*')).some(mark=>Boolean(mark.__transition))
 )).toBe(false);
 expect(errors).toEqual([]);
});

test('explore respects reduced motion and exposes final counts immediately',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/');
 await expect(page.locator('#post-count')).not.toHaveText('—');
 await page.locator('.explore-grid').scrollIntoViewIfNeeded();
 await page.locator('#topic-filter').selectOption('Roommates');
 const data=await page.request.get('/data/aita.json').then(r=>r.json());
 const n=Object.values(data.topics.find(t=>t.name==='Roommates').counts).reduce((a,b)=>a+b,0);
 await expect(page.locator('[data-motion-key="selection-total"]')).toHaveText(n.toLocaleString('en-US'));
 expect(await page.locator('.explore-grid').evaluate(node=>
  Array.from(node.querySelectorAll('*')).some(mark=>Boolean(mark.__transition))
 )).toBe(false);
});
