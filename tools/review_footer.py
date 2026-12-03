"""Review the centered Hardwood footer and migration of old cached batch previews."""
import base64
import copy
import uuid
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'exports'/'layout'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
 page=browser.new_page(viewport={'width':1500,'height':940})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://127.0.0.1:8764');page.evaluate('MatchupBatch.initialized')
 page.select_option('#template-select','hardwood')
 page.fill('#date','MONDAY, NOVEMBER 30');page.fill('#venue','AT JACKSON');page.fill('#time','7:00 PM')
 page.evaluate("layoutEditor.restore({'hardwood:game_date':[120,12],'hardwood:event_venue':[-30,-8],'hardwood:sport_heading':[10,0]},activeTemplate);render()")
 def centers():
  return page.evaluate("layoutEditor.items.filter(i=>['game_date','event_venue'].includes(i.name)).map(i=>({name:i.name,center:[(i.ink[0]+i.ink[2])/2,(i.ink[1]+i.ink[3])/2],offset:i.offset}))")
 for item,y in zip(centers(),[936,990]):
  assert abs(item['center'][0]-960)<2 and abs(item['center'][1]-y)<.01,item
  assert item['offset']==[0,0]
 assert page.evaluate("layoutEditor.items.find(i=>i.name==='sport_heading').offset")==[10,0]
 assert not page.evaluate("current.some(l=>l.name==='tipoff_time')")
 image=page.evaluate('T.draw(T.canvas(),current).toDataURL()')
 (OUT/'centered-footer.png').write_bytes(base64.b64decode(image.split(',')[1]))
 page.fill('#venue','')
 assert abs(centers()[0]['center'][1]-963)<.01
 page.fill('#venue','AT A VERY LONG HIGH SCHOOL LOCATION FOR A TOURNAMENT')
 assert abs(centers()[1]['center'][0]-960)<2
 # Seed legacy cached artwork in isolated browser storage; never touch native saved games.
 snapshot=page.evaluate('MatchupBatch.capture()')
 original={'version':1,'id':str(uuid.uuid4()),'name':'Legacy footer review','updated':'2026-11-29T12:00:00Z',
           'games':[{'id':str(uuid.uuid4()),'snapshot':copy.deepcopy(snapshot),'thumbnail':image} for _ in range(3)],
           'applyUndo':{'games':[]}}
 before=copy.deepcopy(original)
 for game in original['games']:game.pop('thumbnailRevision',None)
 page.evaluate('''async b=>{const db=await new Promise(r=>{const q=indexedDB.open('matchup-maker-batches',1);q.onsuccess=()=>r(q.result)});await new Promise((r,j)=>{const t=db.transaction('batches','readwrite');t.objectStore('batches').clear();t.objectStore('batches').put(b);t.oncomplete=r;t.onerror=()=>j(t.error)})}''',original)
 page.reload();page.evaluate('MatchupBatch.initialized')
 after=page.evaluate('''async id=>{const db=await new Promise(r=>{const q=indexedDB.open('matchup-maker-batches',1);q.onsuccess=()=>r(q.result)});return await new Promise(r=>{const q=db.transaction('batches').objectStore('batches').get(id);q.onsuccess=()=>r(q.result)})}''',original['id'])
 assert after['updated']==before['updated']
 assert after.get('applyUndo')==before.get('applyUndo')
 for old,new in zip(before['games'],after['games']):
  assert new['snapshot']==old['snapshot']
  if new['snapshot']['template']=='hardwood':assert new['thumbnailRevision']=='hardwood-footer-v2'
 assert not page.evaluate("current.some(l=>l.name==='tipoff_time')")
 page.screenshot(path=str(OUT/'centered-footer-app.png'))
 assert not errors,errors
 browser.close()
print('Passed: centered footer, no time, legacy offsets ignored, blank venue, long venue, saved batch preview refresh preserves all game data and undo.')
