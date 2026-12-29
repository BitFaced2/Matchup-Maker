"""Exercise real scaled dragging, boundaries, persistence and all adjusted exports."""
import base64
import io
import json
from pathlib import Path
from zipfile import ZipFile
import xml.etree.ElementTree as ET

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'exports'/'layout'


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
        page=browser.new_page(viewport={'width':1500,'height':940})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8764');page.evaluate('window.templateReady')
        page.select_option('#template-select','hardwood');page.check('#adjust-layout')
        page.select_option('#layout-element','visitor_logo')
        rect=page.locator('#layout-overlay').bounding_box()
        sx,sy=rect['width']/1920,rect['height']/1080
        page.mouse.move(rect['x']+414*sx,rect['y']+540*sy)
        page.mouse.down();page.mouse.move(rect['x']+444*sx,rect['y']+560*sy,steps=5);page.mouse.up()
        offset=page.evaluate("layoutEditor.items.find(i=>i.name==='visitor_logo').offset")
        assert abs(offset[0]-30)<.1 and abs(offset[1]-20)<.1,offset
        page.locator('#layout-overlay').press('ArrowRight');page.locator('#layout-overlay').press('Shift+ArrowDown')
        offset=page.evaluate("layoutEditor.items.find(i=>i.name==='visitor_logo').offset")
        assert abs(offset[0]-31)<.1 and abs(offset[1]-30)<.1,offset
        page.wait_for_timeout(250);page.reload();page.evaluate('window.templateReady');page.check('#adjust-layout')
        assert abs(page.evaluate("layoutEditor.items.find(i=>i.name==='visitor_logo').offset[0]")-31)<.1
        page.click('#swap')
        assert abs(page.evaluate("layoutEditor.items.find(i=>i.name==='home_logo').offset[0]")-31)<.1
        page.select_option('#template-select','courtline')
        assert page.evaluate('layoutEditor.items.every(i=>i.offset.every(v=>v===0))')
        page.select_option('#template-select','hardwood');page.click('#swap')
        # Each selected element stops at both limits, including text ink rather than its full alignment box.
        for template in page.evaluate('T.templates.map(t=>t.id)'):
            page.select_option('#template-select',template)
            ids=page.evaluate('layoutEditor.items.map(i=>i.name)')
            footer='tipoff_time' if template=='audio-only' else 'event_venue'
            assert {'brand_logo','visitor_logo','home_logo','competition','sport_heading',footer}<=set(ids)
            for name in ids:
                page.select_option('#layout-element',name)
                for value in ['9999','-9999']:
                    for axis in ['x','y']:
                        page.fill('#layout-'+axis,value);page.locator('#layout-'+axis).dispatch_event('change')
                    item=page.evaluate('name=>layoutEditor.items.find(i=>i.name===name)',name)
                    assert all(item['ink'][i]>=item['region'][i]-.01 for i in [0,1]),(template,item)
                    assert all(item['ink'][i]<=item['region'][i]+.01 for i in [2,3]),(template,item)
                page.click('#layout-reset')
            if page.locator('#layout-reset-all').is_enabled():page.click('#layout-reset-all')
        page.select_option('#template-select','hardwood')
        for name,x,y in [('visitor_logo',24,-20),('home_logo',-12,8),('brand_logo',8,6),('competition',-20,8),('visitor_name',24,3),('event_venue',8,3)]:
            page.select_option('#layout-element',name)
            for axis,value in [('x',x),('y',y)]:
                page.fill('#layout-'+axis,str(value));page.locator('#layout-'+axis).dispatch_event('change')
        expected=page.evaluate('current.map(l=>l.type==="image"?{name:l.name,box:l.box}:l)')
        clean=base64.b64decode(page.evaluate('T.draw(T.canvas(),current).toDataURL("image/png")').split(',')[1])
        page.check('#guides')
        for kind in ['png','jpg','gtzip','psd']:
            with page.expect_download(timeout=60000) as download:page.click(f'[data-export="{kind}"]')
            path=OUT/('adjusted.'+kind);download.value.save_as(path)
            if kind in ['png','psd','jpg']:
                with Image.open(path) as im:
                    assert im.size==(1920,1080)
                    if kind!='jpg':
                        diff=ImageChops.difference(im.convert('RGB'),Image.open(io.BytesIO(clean)).convert('RGB'))
                        assert max(hi for _,hi in diff.getextrema())<=1,kind
            if kind=='gtzip':
                with ZipFile(path) as z:
                    doc=ET.fromstring(z.read('document.xml'))
                    for layer in expected:
                        if layer.get('type')=='text':
                            tb=doc.find(f'.//TextBlock[@Name="{layer["name"]}"]')
                            assert tb.get('Location')==f'{layer["x"]},{layer["y"]},0'
                        elif layer.get('box'):
                            rect=doc.find(f'.//Rectangle[@Name="{layer["name"]}"]')
                            assert rect.get('Location')==f'{round(layer["box"][0])},{round(layer["box"][1])},0'
            if kind=='psd':
                decoded=page.evaluate('''data=>{const d=agPsd.readPsd(Uint8Array.from(atob(data),c=>c.charCodeAt(0)),{skipLayerImageData:true,skipCompositeImageData:true});return d.children.filter(l=>l.text).map(l=>({text:l.text.text.replace(/\\r$/,''),transform:l.text.transform}));}''',base64.b64encode(path.read_bytes()).decode())
                assert len(decoded)==len([l for l in expected if l.get('type')=='text' and l['value']])
                assert all(all(isinstance(v,(int,float)) for v in l['transform']) for l in decoded)
        page.screenshot(path=str(OUT/'editor.png'))
        page.check('#backplate');assert not page.locator('#layout-overlay').is_visible()
        page.uncheck('#backplate');page.click('#layout-reset-all')
        assert page.evaluate('layoutEditor.items.every(i=>i.offset.every(v=>v===0))')
        assert not errors,errors
        (OUT/'validation.json').write_text(json.dumps({'templates':page.evaluate('T.templates.length'),'scaled_drag':True,'keyboard_nudge':True,'boundaries':True,'reload_and_swap':True,'formats':['PNG','JPG','GTZIP','PSD'],'overlays_excluded':True,'errors':errors},indent=2))
        browser.close()
    print('Layout checks passed for all templates, dragging, nudging, boundaries, persistence, reset, and four export formats.')


if __name__=='__main__':main()
