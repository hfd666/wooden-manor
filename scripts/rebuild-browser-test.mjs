// Optional real-browser regression using the locally installed Chrome.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(resolve('dist/积木庄园.html')).href);
 await page.waitForFunction(()=>window.__manor?.state().canFire,{},{timeout:30000});
 const identity=await page.evaluate(()=>window.__manor.sceneIdentity());
 await page.evaluate(()=>{window.__loadingShown=false;const loading=document.getElementById('loading');new MutationObserver(()=>{if(!loading.classList.contains('hidden'))window.__loadingShown=true;}).observe(loading,{attributes:true,attributeFilter:['class']});});
 // Rotate/tilt a point over the building, then confirm that both view angles
 // and all persistent scene identities remain unchanged across a rebuild.
 await page.mouse.move(195,420);await page.mouse.down();await page.mouse.move(224,450,{steps:8});await page.mouse.up();
 await page.waitForTimeout(550);
 const view=await page.evaluate(()=>window.__manor.state());
 await page.locator('#restart').click();
 await page.waitForFunction(()=>!window.__manor.state().rebuilding&&window.__manor.state().canFire);
 const reset=await page.evaluate(()=>window.__manor.state());
 assert.equal(reset.shots,0);assert.equal(reset.stageAngle,view.stageAngle);assert.equal(reset.viewElev,view.viewElev);
 assert.deepEqual(await page.evaluate(()=>window.__manor.sceneIdentity()),identity);
 await page.evaluate(()=>localStorage.setItem('wooden-manor:records:v1',JSON.stringify({'angkor-wat':{shots:1,rate:90}})));
 await page.locator('#switch-build').click();
 assert.equal(await page.locator('.level-row').count(),10);
 assert.equal(await page.locator('.level-row:not(:disabled)').count(),4);
 assert((await page.locator('[data-level-id="angkor-wat"]').textContent()).includes('8100'));
 assert(await page.evaluate(()=>!window.__manor.state().canFire));
 await page.locator('[data-level-id="angkor-wat"]').click();
 await page.waitForFunction(()=>window.__manor.state().level===3&&window.__manor.state().canFire);
 assert.deepEqual(await page.evaluate(()=>window.__manor.sceneIdentity()),identity);
 assert.equal(await page.evaluate(()=>window.__manor.state().parts),82);
 assert.deepEqual(await page.evaluate(()=>window.__manor.state().loadedLevels),['arc-triomphe','angkor-wat']);
 await page.locator('#switch-build').click();await page.locator('.level-close').click();
 assert.equal(await page.evaluate(()=>window.__manor.state().level),3);
 assert.equal(await page.evaluate(()=>window.__loadingShown),false);
 assert.deepEqual(errors,[]);
 console.log('PASS: Chrome mobile viewport retry preserve static scene and viewing angles without showing loading.');
}finally{await browser.close();}
