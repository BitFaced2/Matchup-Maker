"""Render review artifacts and exercise browser exports against the local preview."""
import base64
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'exports'

def main():
    OUT.mkdir(exist_ok=True);(ROOT/'design').mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
        page=browser.new_page(viewport={'width':1600,'height':1120})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8764');page.evaluate('window.templateReady');page.select_option('#template-select','classic')
        def save(path):
            data=page.evaluate("document.getElementById('preview').toDataURL('image/png')")
            path.write_bytes(base64.b64decode(data.split(',')[1]))
        save(OUT/'01_jackson_vs_wellston.png')
        save(ROOT/'design/classic-example.png')
        page.screenshot(path=str(OUT/'studio-preview.png'),full_page=True)
        with page.expect_download() as download:page.click('[data-export=gtzip]')
        download.value.save_as(ROOT/'design/Classic.gtzip')
        assert download.value.failure() is None
        with page.expect_download() as download:page.click('[data-export=jpg]')
        download.value.save_as(OUT/'01_jackson_vs_wellston.jpg')
        page.check('#guides')
        with page.expect_download() as download:page.click('[data-export=png]')
        download.value.save_as(OUT/'guide_free_export.png')
        from PIL import Image,ImageChops
        with Image.open(OUT/'01_jackson_vs_wellston.png') as a,Image.open(OUT/'guide_free_export.png') as b:
            assert ImageChops.difference(a,b).getbbox() is None,'Guides leaked into export'
        page.uncheck('#guides');page.check('#backplate');save(ROOT/'design/classic-backplate.png');page.uncheck('#backplate')
        for away,home,name in [('vinton_county','oak_hill','02_vinton_county_vs_oak_hill'),('ironton','wheelersburg','03_ironton_vs_wheelersburg')]:
            for side,school_id in [('away',away),('home',home)]:
                page.select_option('#'+side+'School',school_id)
                page.wait_for_function('([side,id])=>state[side+"Name"]===SCHOOL_CATALOG.find(s=>s.id===id).name',arg=[side,school_id])
            save(OUT/(name+'.png'))
        page.select_option('#awaySchool','bloom-carroll')
        page.wait_for_function('state.awayLogo === null')
        assert 'no saved logo' in page.locator('#status').inner_text()
        page.fill('#awayName','WASHINGTON COURT HOUSE');page.fill('#homeName','NOTRE DAME–CATHEDRAL LATIN')
        page.fill('#awayColor','#b51e32');page.fill('#homeColor','#b51e32');page.fill('#venue','')
        fit=page.evaluate("current.filter(l=>l.type==='text').map(l=>({name:l.name,size:l.size,x:l.x,y:l.y,w:l.w,h:l.h}))")
        assert all(l['x']>=64 and l['x']+l['w']<=1856 and l['y']+l['h']<=1026 for l in fit)
        save(OUT/'04_long_names_same_colors.png')
        assert not errors,errors
        (OUT/'validation.json').write_text(json.dumps({'browser_errors':errors,'checks':['PNG and JPG exports','editable GT download','guides excluded from exports','individual school selectors','missing logo fallback','long name fit','matching colors','empty optional venue'],'text_geometry':fit},indent=2),encoding='utf-8')
        browser.close()
    print('Browser export and layout checks passed; review images saved.')

if __name__=='__main__':main()
