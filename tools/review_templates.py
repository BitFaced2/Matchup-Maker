"""Validate all template outputs and generate the template comparison."""
import base64
import io
import json
from pathlib import Path
import zipfile
import xml.etree.ElementTree as ET
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'exports/templates'
DESIGN=ROOT/'design'

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
        page=browser.new_page(viewport={'width':1600,'height':1120})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8764');page.evaluate('window.templateReady')
        choices=page.evaluate('T.templates.map(({id,name})=>({id,name}))')
        samples=[];audits=[]
        original=page.evaluate('Object.fromEntries(fields.map(f=>[f,document.getElementById(f).value]))')
        for template in choices:
            key,name=template['id'],template['name']
            page.select_option('#template-select',key)
            assert page.input_value('#template-select')==key
            assert page.locator('aside #template-thumbnail').count()==1
            assert page.locator('#template-picker').count()==0
            assert page.evaluate('Object.fromEntries(fields.map(f=>[f,document.getElementById(f).value]))')==original
            raw=page.evaluate("document.getElementById('preview').toDataURL('image/png')")
            samples.append((name,raw))
            (DESIGN/f'{key}-example.png').write_bytes(base64.b64decode(raw.split(',')[1]))
            expected=page.evaluate('current.map(l=>l.type==="image"?{name:l.name,box:l.box}:l)')
            for kind in ['png','jpg','gtzip']:
                with page.expect_download() as info:page.click(f'[data-export="{kind}"]')
                download=info.value
                assert download.suggested_filename.startswith(key+'_')
                destination=(DESIGN/(name.replace(' ','')+'.gtzip')) if kind=='gtzip' else (OUT/(key+'.'+kind))
                download.save_as(destination);assert download.failure() is None
                if kind!='gtzip':
                    with Image.open(destination) as im:assert im.size==(1920,1080);im.verify()
                else:
                    with zipfile.ZipFile(destination) as z:
                        assert z.testzip() is None
                        doc=ET.fromstring(z.read('document.xml'))
                        for layer in expected:
                            if layer.get('type')=='text':
                                assert doc.find(f'.//TextBlock[@Name="{layer["name"]}"]').attrib['Text']==layer['value']
                            if layer.get('box'):
                                x,y,right,bottom=layer['box'];rect=doc.find(f'.//Rectangle[@Name="{layer["name"]}"]')
                                assert rect.attrib['Location']==f'{x},{y},0'
                                assert rect.attrib['Dimensions']==f'{right-x},{bottom-y},0'
                        assert len(doc.findall('.//TextBlock'))==sum(l.get('type')=='text' and bool(l['value']) for l in expected)
                        if key=='audio-only':
                            assert doc.find('.//Rectangle[@Name="audio_only"]') is not None
            page.check('#backplate')
            plate=page.evaluate("document.getElementById('preview').toDataURL('image/png')")
            (DESIGN/f'{key}-backplate.png').write_bytes(base64.b64decode(plate.split(',')[1]))
            # A backplate must not contain any selected schools/colors/game fields.
            page.fill('#awayName','A DIFFERENT SCHOOL');page.fill('#awayColor','#ffffff')
            changed=page.evaluate("document.getElementById('preview').toDataURL('image/png')")
            before=Image.open(io.BytesIO(base64.b64decode(plate.split(',')[1]))).convert('RGB')
            after=Image.open(io.BytesIO(base64.b64decode(changed.split(',')[1]))).convert('RGB')
            # Chromium may change a channel by one during GPU/CPU readback.
            assert max(hi for _,hi in ImageChops.difference(before,after).getextrema())<=1
            page.uncheck('#backplate')
            page.fill('#awayName','WASHINGTON COURT HOUSE');page.fill('#homeName','NOTRE DAME–CATHEDRAL LATIN')
            page.fill('#homeColor','#ffffff')
            if page.is_visible('#venue'):page.fill('#venue','')
            geometry=page.evaluate('current.filter(l=>l.type==="text").map(l=>({name:l.name,x:l.x,y:l.y,w:l.w,h:l.h,size:l.size}))')
            assert all(l['x']>=64 and l['x']+l['w']<=1856 and l['y']>=54 and l['y']+l['h']<=1026 for l in geometry), (key,geometry)
            name_rows=[l for l in geometry if l['name'] in ['visitor_name','home_name']]
            assert all(l['size']>=28 for l in name_rows)
            # Empty logo fallback must remain a native editable initials field.
            page.evaluate('window.savedLogo=state.awayLogo;state.awayLogo=null;render()')
            assert page.evaluate('current.some(l=>l.name==="visitor_initials" && l.value==="WCH")')
            page.evaluate('state.awayLogo=window.savedLogo')
            for field,value in original.items():
                if field=='venue' and page.is_hidden('#venue'):continue
                if field in ('category','sport'):page.select_option('#'+field,value)
                else:page.fill('#'+field,value)
            audits.append({'template':key,'formats':['png','jpg','gtzip'],'text_safe_area':True,'logo_coordinates_match':True})
        page.reload();page.evaluate('window.templateReady')
        assert page.input_value('#template-select')==choices[-1]['id']
        page.evaluate("localStorage.setItem('mm.template','after-hours')")
        page.reload();page.evaluate('window.templateReady')
        assert page.input_value('#template-select')=='hardwood'
        page.screenshot(path=str(OUT/'picker.png'),full_page=True)
        page.set_viewport_size({'width':1100,'height':900})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
        # Comparison sheet uses the unaltered browser render of each template.
        comparison=browser.new_page(viewport={'width':1600,'height':1020},device_scale_factor=1)
        cards=''.join(f'<section><h2>{name}</h2><img src="{src}"></section>' for name,src in samples)
        comparison.set_content('<style>body{margin:0;padding:24px;background:#0b1017;color:#eef3f9;font:18px Arial}h1{font-size:28px;margin:0 0 22px}main{display:grid;grid-template-columns:1fr 1fr;gap:20px}h2{font-size:18px;margin:0;padding:14px;background:#182331}img{width:100%;display:block}section{border:1px solid #354354}</style><h1>Matchup Maker / Basketball templates</h1><main>'+cards+'</main>')
        comparison.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
        comparison.screenshot(path=str(DESIGN/'template-comparison.png'),full_page=True)
        (OUT/'validation.json').write_text(json.dumps({'browser_errors':errors,'templates':audits},indent=2),encoding='utf-8')
        browser.close()
    print('All templates: PNG/JPG/GTZIP exports, logo coordinates, editable text, backplates, long names and selection checks passed.')

if __name__=='__main__':main()
