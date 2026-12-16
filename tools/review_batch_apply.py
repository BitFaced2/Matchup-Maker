"""Exercise apply/undo through the UI using isolated browser storage."""
import copy
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT=Path(__file__).resolve().parents[1]/'exports'/'batches'

def main():
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
  page=browser.new_page(viewport={'width':1500,'height':940})
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  page.goto('http://127.0.0.1:8764');page.evaluate('MatchupBatch.initialized')
  def stored():
   return page.evaluate('''async()=>{const db=await new Promise((r,j)=>{const q=indexedDB.open('matchup-maker-batches',1);q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});return await new Promise((r,j)=>{const q=db.transaction('batches').objectStore('batches').get(document.getElementById('batch-select').value);q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)})}''')
  def offsets(values):
   page.evaluate('(v)=>{layoutEditor.restore(v,activeTemplate);render()}',values)
  def save():
   page.click('#match-save');page.wait_for_function("document.getElementById('match-state').textContent==='Saved matchup open'")
  def apply(style=True,text=True,logos=False):
   page.click('#batch-apply')
   assert not page.is_checked('#apply-logos')
   page.set_checked('#apply-style',style);page.set_checked('#apply-text',text);page.set_checked('#apply-logos',logos)
   page.click('#batch-apply-start');page.wait_for_function("!document.getElementById('batch-apply-dialog').open")
  page.select_option('#template-select','hardwood')
  offsets({'hardwood:sport_heading':[12,3],'hardwood:school-logo:jackson':[20,8],'hardwood:school-logo:wellston':[-15,5],'hardwood:brand_logo':[2,3]})
  save()
  page.click('#match-new')
  for side,school in [('away','wellston'),('home','jackson')]:
   page.select_option('#'+side+'School',school);page.wait_for_function('assetLoads===0')
  page.select_option('#category','BOYS BASKETBALL');page.fill('#date','FRIDAY, DECEMBER 4');page.fill('#time','7:30 PM');page.fill('#venue','AT JACKSON')
  offsets({'hardwood:sport_heading':[-12,1],'hardwood:school-logo:wellston':[-10,9],'hardwood:school-logo:jackson':[5,13],'hardwood:brand_logo':[1,2]})
  save();before=stored();assert len(before['games'])==2
  page.locator('.batch-open').first.click()
  # Restore decodes images asynchronously before applying the saved offsets.
  page.wait_for_function("!document.querySelector('main').inert")
  # Unsaved game-specific fields must not leak into any saved entry.
  page.fill('#time','UNSAVED TIME')
  offsets({'hardwood:sport_heading':[18,2],'hardwood:school-logo:jackson':[25,10],'hardwood:school-logo:wellston':[-20,7],'hardwood:brand_logo':[4,3]})
  apply()
  after=stored()
  for original,game in zip(before['games'],after['games']):
   for key in ['fields','logos','brand']:assert game['snapshot'][key]==original['snapshot'][key],key
   for key in ['hardwood:school-logo:jackson','hardwood:school-logo:wellston','hardwood:brand_logo']:
    assert game['snapshot']['offsets'][key]==original['snapshot']['offsets'][key],key
   assert game['snapshot']['offsets']['hardwood:sport_heading']==[18,2]
   assert game['thumbnail']!=original['thumbnail']
  assert page.input_value('#time')=='UNSAVED TIME'
  assert page.locator('#match-state').inner_text()=='Unsaved changes'
  assert not page.is_disabled('#batch-undo')
  # Durable undo restores exactly the prior saved games, without a duplicate entry.
  page.reload();page.evaluate('MatchupBatch.initialized');page.click('#batch-undo')
  page.wait_for_function("document.getElementById('status').textContent==='Batch changes undone.'")
  assert stored()['games']==before['games'];assert page.is_disabled('#batch-undo')
  # Left/right offsets must map to the target's own identities, even when swapped.
  offsets({'hardwood:school-logo:jackson':[25,10],'hardwood:school-logo:wellston':[-20,7],'hardwood:brand_logo':[4,3]})
  apply(False,False,True);after=stored()
  for original,game in zip(before['games'],after['games']):
   s=game['snapshot'];assert s['fields']==original['snapshot']['fields']
   assert s['offsets']['hardwood:visitor_logo']==[25,10]
   assert s['offsets']['hardwood:home_logo']==[-20,7]
   assert s['offsets']['hardwood:brand_logo']==[4,3]
   assert s['offsets']['hardwood:sport_heading']==original['snapshot']['offsets']['hardwood:sport_heading']
  # Unselected source text changes remain unsaved; saving invalidates batch undo.
  save();assert page.is_disabled('#batch-undo');assert 'applyUndo' not in stored()
  # Style-only updates template/backdrops without replacing text or logo offsets.
  prior=stored();page.select_option('#template-select','courtline');page.check('#logo-backdrops');apply(True,False,False)
  for original,game in zip(prior['games'],stored()['games']):
   s=game['snapshot'];assert s['template']=='courtline' and s['logoBackdrops']
   assert s['fields']==original['snapshot']['fields'];assert s['logos']==original['snapshot']['logos']
   assert s['offsets'].get('courtline:sport_heading',[0,0])==original['snapshot']['offsets'].get('hardwood:sport_heading',[0,0])
  # No choice and Cancel never modify persisted data.
  unchanged=stored();page.click('#batch-apply')
  for selector in ['#apply-style','#apply-text','#apply-logos']:page.uncheck(selector)
  page.click('#batch-apply-start');page.wait_for_function("document.getElementById('batch-apply-status').textContent==='Choose at least one option.'")
  page.click('#batch-apply-cancel');assert stored()==unchanged
  # A failed write keeps the saved batch and its previous undo point intact.
  page.evaluate('''()=>{window.originalTx=IDBDatabase.prototype.transaction;IDBDatabase.prototype.transaction=function(...args){if(args[1]==='readwrite')throw Error('Simulated disk failure');return window.originalTx.apply(this,args)}}''')
  page.click('#batch-apply');page.click('#batch-apply-start')
  page.wait_for_function("document.getElementById('batch-apply-status').textContent.includes('Simulated disk failure')")
  assert stored()==unchanged
  page.evaluate('()=>{IDBDatabase.prototype.transaction=window.originalTx}');page.click('#batch-apply-cancel')
  page.reload();page.evaluate('MatchupBatch.initialized');apply()
  assert page.locator('#match-state').inner_text()=='Saved matchup open'
  for width,height in [(1920,1080),(1500,940),(1280,720),(900,620)]:
   page.set_viewport_size({'width':width,'height':height})
   assert page.evaluate('document.documentElement.scrollHeight<=innerHeight'),(width,height)
   for sel in ['#batch-apply','#batch-undo','#batch-export']:
    box=page.locator(sel).bounding_box();assert box['y']+box['height']<=height,(sel,width,height)
  page.set_viewport_size({'width':1500,'height':940});OUT.mkdir(parents=True,exist_ok=True)
  page.click('#batch-apply');page.screenshot(path=str(OUT/'apply-dialog.png'))
  assert not errors,errors
  browser.close()
 print('Passed: selected groups, preserved game data, side-based logos, thumbnails, restart undo, invalidation, failed writes, cancel and viewport fit.')

if __name__=='__main__':main()
