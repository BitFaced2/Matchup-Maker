"""Save/reopen real browser batches and export snapshots without touching the editor."""
import base64
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

OUT=Path(__file__).resolve().parents[1]/'exports'/'batches'


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
        page=browser.new_page(viewport={'width':1500,'height':1000})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept('Second batch') if d.type=='prompt' else d.accept())
        page.goto('http://127.0.0.1:8764');page.evaluate('MatchupBatch.initialized')
        assert page.eval_on_selector_all('aside select','els=>els.slice(0,3).map(el=>el.id)') == ['sport','template-select','batch-select']
        assert page.is_disabled('#batch-delete')
        page.select_option('#template-select','hardwood')
        page.fill('#batch-name','Weekly games');page.locator('#batch-name').press('Tab')
        page.check('#adjust-layout');page.select_option('#layout-element','visitor_logo')
        page.fill('#layout-x','25');page.locator('#layout-x').press('Tab')
        page.fill('#date','MONDAY, NOVEMBER 30');page.fill('#time','7:00 PM')
        page.click('#match-save');page.wait_for_function("document.querySelectorAll('.batch-game').length===1")
        first_id=page.locator('.batch-open').get_attribute('data-game')
        batch_id=page.input_value('#batch-select')
        expected=page.evaluate('T.draw(T.canvas(),current).toDataURL()')
        (OUT/'expected-first.png').write_bytes(base64.b64decode(expected.split(',')[1]))
        page.click('#match-new')
        assert page.input_value('#awayName')==''
        page.select_option('#awaySchool','jackson');page.wait_for_function("document.getElementById('awayName').value==='Jackson' && assetLoads===0")
        page.select_option('#homeSchool','wellston');page.wait_for_function("document.getElementById('homeName').value==='Wellston' && assetLoads===0")
        page.select_option('#category','BOYS BASKETBALL')
        page.fill('#date','FRIDAY, DECEMBER 4')
        page.select_option('#layout-element','visitor_logo')
        page.fill('#layout-x','-20');page.locator('#layout-x').press('Tab')
        page.click('#match-save');page.wait_for_function("document.querySelectorAll('.batch-game').length===2")
        second_id=page.locator('.batch-open').nth(1).get_attribute('data-game')
        page.click(f'[data-game="{first_id}"]')
        page.wait_for_function("layoutEditor.items.find(i=>i.name==='visitor_logo').offset[0]===25")
        actual=page.evaluate('T.draw(T.canvas(),current).toDataURL()')
        (OUT/'actual-first.png').write_bytes(base64.b64decode(actual.split(',')[1]))
        diff=ImageChops.difference(Image.open(OUT/'actual-first.png').convert('RGB'),Image.open(OUT/'expected-first.png').convert('RGB'))
        assert max(hi for _,hi in diff.getextrema())<=1
        page.fill('#time','7:30 PM');page.click('#match-save')
        page.wait_for_function("document.getElementById('match-state').textContent==='Saved matchup open'")
        assert page.locator('.batch-game').count()==2
        # Revert the update so exact output comparison below is meaningful.
        page.fill('#time','7:00 PM');page.click('#match-save')
        page.wait_for_function("document.getElementById('match-state').textContent==='Saved matchup open'")
        page.locator('.batch-game').nth(0).get_by_text('Duplicate',exact=True).click()
        page.wait_for_function("document.querySelectorAll('.batch-game').length===3")
        page.locator('.batch-game').nth(2).get_by_text('Remove',exact=True).click()
        page.wait_for_function("document.querySelectorAll('.batch-game').length===2")
        page.click('#batch-new');page.wait_for_function("document.getElementById('batch-name').value==='Second batch'")
        other_id=page.input_value('#batch-select')
        page.click('#batch-new');page.wait_for_function("!document.querySelector('main').inert")
        keep_id=page.input_value('#batch-select')
        assert keep_id!=other_id
        page.select_option('#batch-select',batch_id)
        page.wait_for_function("document.querySelectorAll('.batch-game').length===2")
        page.reload();page.evaluate('MatchupBatch.initialized')
        page.select_option('#batch-select',batch_id)
        page.wait_for_function("document.querySelectorAll('.batch-game').length===2")
        page.click(f'[data-game="{second_id}"]')
        page.wait_for_function("layoutEditor.items.find(i=>i.name==='visitor_logo').offset[0]===-20")
        assert page.input_value('#category')=='BOYS BASKETBALL'
        # Mock only the directory picker/writes; real format generation still runs.
        from tempfile import TemporaryDirectory
        temp=TemporaryDirectory(prefix='matchup-export-review-')
        export_root=Path(temp.name)
        def write_file(data):
            destination=export_root/data['name'];destination.parent.mkdir(parents=True,exist_ok=True)
            destination.write_bytes(base64.b64decode(data['data']))
        page.expose_function('testWriteFile',write_file)
        page.evaluate('''()=>{
         function directory(name,path=''){
          const dirs=new Map(),files=new Map();
          return {name,getDirectoryHandle:async(child,options={})=>{
           if(!dirs.has(child)){if(!options.create)throw new DOMException('Missing','NotFoundError');dirs.set(child,directory(child,path+child+'/'));}return dirs.get(child);
          },getFileHandle:async(child,options={})=>{
           if(!files.has(child)){if(!options.create)throw new DOMException('Missing','NotFoundError');files.set(child,{createWritable:async()=>({write:async blob=>{
            const data=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(blob)});
            await window.testWriteFile({name:path+child,data});
           },close:async()=>{},abort:async()=>{}})});}return files.get(child);
          }};
         }
         const root=directory('test');window.showDirectoryPicker=async()=>root;
        }''')
        before=page.evaluate('MatchupBatch.capture()')
        page.click('#batch-export')
        for kind in ['jpg','gtzip','psd']:page.check(f'.batch-formats input[value="{kind}"]')
        page.click('#batch-export-start')
        page.wait_for_function("document.getElementById('batch-export-status').textContent.startsWith('Finished: 8 of 8')",timeout=120000)
        assert page.evaluate('MatchupBatch.capture()')==before
        output=next((export_root/'Weekly games'/'PNG').glob('01 - Girls - *.png'))
        diff=ImageChops.difference(Image.open(output).convert('RGB'),Image.open(OUT/'expected-first.png').convert('RGB'))
        # Chromium may change edge antialiasing after a reload/GPU readback.
        assert max(ImageStat.Stat(diff).mean)<.1
        for extension in ['png','jpg','gtzip','psd']:
            names=sorted(p.name for p in (export_root/'Weekly games'/extension.upper()).iterdir())
            assert names==[f'01 - Girls - Jackson vs Wellston.{extension}',f'02 - Boys - Jackson vs Wellston.{extension}'],names
        page.click('#batch-export-start')
        page.wait_for_function("document.getElementById('batch-export-status').textContent.startsWith('Finished: 8 of 8') && document.getElementById('batch-export-status').textContent.includes('(2)')",timeout=120000)
        assert len(list(export_root.rglob('*.*')))==16
        assert len(list((export_root/'Weekly games (2)'/'PNG').iterdir()))==2
        temp.cleanup()
        page.click('#batch-export-cancel');page.screenshot(path=str(OUT/'queue.png'))
        page.fill('#date','Unsaved edit')
        page.click('#batch-delete')
        assert page.is_disabled('#batch-delete-confirm') and page.input_value('#batch-delete-select')==''
        assert page.locator('#batch-delete-select option').count()==4
        page.select_option('#batch-delete-select',batch_id)
        assert 'Current' in page.inner_text('#batch-delete-select option:checked')
        summary=page.inner_text('#batch-delete-summary')
        assert 'Weekly games' in summary and '2 saved matchups' in summary and 'Unsaved changes' in summary
        page.screenshot(path=str(OUT/'delete.png'))
        page.click('#batch-delete-cancel')
        assert page.input_value('#date')=='Unsaved edit' and page.locator('.batch-game').count()==2
        page.click('#batch-delete')
        assert page.is_disabled('#batch-delete-confirm')
        page.select_option('#batch-delete-select',other_id)
        page.keyboard.press('Escape')
        assert page.input_value('#batch-select')==batch_id and page.locator('.batch-game').count()==2
        before=page.evaluate('MatchupBatch.capture()')
        page.click('#batch-delete');page.select_option('#batch-delete-select',other_id)
        summary=page.inner_text('#batch-delete-summary')
        assert 'Second batch' in summary and '0 saved matchups' in summary and 'Unsaved changes' not in summary
        assert page.input_value('#batch-select')==batch_id
        page.click('#batch-delete-confirm')
        page.wait_for_function("!document.querySelector('main').inert")
        assert page.evaluate('MatchupBatch.capture()')==before
        assert page.inner_text('#match-state')=='Unsaved changes' and page.input_value('#batch-select')==batch_id
        assert page.locator('.batch-game').count()==2
        assert set(page.eval_on_selector_all('#batch-select option','els=>els.map(el=>el.value)'))=={batch_id,keep_id}
        page.click('#batch-delete');page.select_option('#batch-delete-select',batch_id);page.click('#batch-delete-confirm')
        page.wait_for_function("!document.querySelector('main').inert")
        assert page.input_value('#batch-name')=='Second batch'
        page.reload();page.evaluate('MatchupBatch.initialized')
        assert page.locator('#batch-select option').count()==1 and page.input_value('#batch-select')==keep_id
        page.click('#batch-delete');page.select_option('#batch-delete-select',keep_id);page.click('#batch-delete-confirm')
        page.wait_for_function("!document.querySelector('main').inert")
        assert page.is_disabled('#batch-delete') and page.is_disabled('#batch-undo')
        assert page.locator('.batch-game').count()==0 and page.inner_text('#match-state')=='New matchup'
        page.reload();page.evaluate('MatchupBatch.initialized')
        assert page.is_disabled('#batch-delete')
        page.click('#batch-new')
        page.wait_for_function("!document.querySelector('main').inert")
        assert page.is_enabled('#batch-delete') and page.locator('#batch-select option').count()==1
        assert not errors,errors
        (OUT/'validation.json').write_text(json.dumps({'independent_layouts':True,'reload':True,'update_duplicate_remove':True,'named_batches':True,'formats':['png','jpg','gtzip','psd'],'export_preserves_editor':True}))
        browser.close()
    print('Passed: saved snapshots, independent positions, update/duplicate/remove, named batches, reload, batch exports and confirmed deletion.')


if __name__=='__main__':main()
