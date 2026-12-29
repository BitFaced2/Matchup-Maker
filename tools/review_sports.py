"""Run against launch.py with fresh Chrome storage. Never writes desktop data."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe', headless=True)
        page = browser.new_page(viewport={'width': 1500, 'height': 940})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:8764')
        page.evaluate('MatchupBatch.initialized')
        page.click('#add-team')
        page.fill('#team-name', 'New Ridge')
        page.set_input_files('#team-logo', ROOT / 'web/assets/schools/Adena.png')
        page.click('#team-submit')
        page.wait_for_selector('#team-dialog', state='hidden')
        page.reload()
        page.evaluate('MatchupBatch.initialized')
        for side in ['away', 'home']:
            page.select_option('#'+side+'School', label='New Ridge')
            page.wait_for_function('assetLoads===0')
            assert page.input_value('#'+side+'Name')=='New Ridge'
            assert page.evaluate('s=>state[s+"Logo"].naturalWidth>0', side)
        page.select_option('#homeSchool','jackson')
        page.wait_for_function('assetLoads===0')
        page.click('#add-team')
        page.fill('#team-name','new ridge')
        page.set_input_files('#team-logo', ROOT / 'web/assets/schools/Adena.png')
        page.click('#team-submit')
        assert 'already' in page.inner_text('#team-error')
        page.click('#team-cancel')
        templates = page.evaluate('T.templates.map(t=>t.id)')
        assert 'audio-only' in templates
        out = ROOT / 'exports/sports'
        out.mkdir(parents=True, exist_ok=True)
        for sport in ['FOOTBALL','BASEBALL','BASKETBALL','SOCCER','WRESTLING','VOLLEYBALL']:
            page.select_option('#sport', sport)
            assert page.input_value('#category').endswith(' '+sport)
            assert page.input_value('#time')==page.evaluate('timeDefault(state.sport)')
            for template in templates:
                page.select_option('#template-select',template)
                assert page.evaluate("current.find(l=>l.name==='sport_heading').value")==sport
                if template in ('hardwood','audio-only'):
                    audio = template=='audio-only'
                    assert page.is_hidden('#venue')==audio
                    assert page.evaluate("current.some(l=>l.name==='audio_only' && l.type==='image')")==audio
                    if audio:
                        for key,name in [('date','game_date'),('time','tipoff_time')]:
                            assert page.evaluate('n=>current.find(l=>l.name===n).value',name)==page.input_value('#'+key).upper()
                    page.locator('#preview').screenshot(path=str(out/(sport+('-audio' if audio else '')+'.png')))
        page.select_option('#template-select','audio-only')
        page.fill('#time','7 PM')
        page.select_option('#sport','FOOTBALL')
        assert page.input_value('#time')=='7 PM'
        page.click('#match-save')
        page.wait_for_function("!document.querySelector('main').inert")
        page.reload()
        page.evaluate('MatchupBatch.initialized')
        assert page.input_value('#sport')=='FOOTBALL'
        assert page.input_value('#template-select')=='audio-only'
        assert page.input_value('#awayName')=='New Ridge'
        assert page.evaluate("""async()=>{
          const saved=MatchupBatch.capture();
          const rendered=await MatchupBatch.scene(saved);
          if(!rendered.some(l=>l.name==='audio_only')||rendered.find(l=>l.name==='tipoff_time').value!=='7 PM')return false;
          if(rendered.find(l=>l.name==='sport_heading').value!=='FOOTBALL')return false;
          delete saved.fields.sport;
          return (await MatchupBatch.scene(saved)).find(l=>l.name==='sport_heading').value==='BASKETBALL';
        }""")
        assert not errors, errors
        browser.close()
    print(f'Passed all {6*len(templates)} sport/template previews, library save/reload, duplicate guard, saved sport and legacy default.')


if __name__=='__main__':
    main()
