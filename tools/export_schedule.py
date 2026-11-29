"""Export a JSON game schedule through the app's shared template renderer."""
import argparse
import csv
from datetime import date
import html
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET
from zipfile import ZipFile

from PIL import Image
from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('schedule', type=Path)
    parser.add_argument('--template', default='hardwood')
    parser.add_argument('--url', default='http://127.0.0.1:8764')
    args = parser.parse_args()
    games = json.loads(args.schedule.read_text(encoding='utf-8'))
    output = args.schedule.parent
    records, cards = [], []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe', headless=True)
        page = browser.new_page(viewport={'width':1600, 'height':1000})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(args.url)
        page.evaluate('window.templateReady')
        page.select_option('#template-select', args.template)
        for game in games:
            day = date.fromisoformat(game['date'])
            label = day.strftime('%A, %B ') + str(day.day)
            names = page.evaluate('''async game=>{
                const names={};
                for(const side of ['away','home']){
                    const id=game[side];
                    const school=SCHOOL_CATALOG.find(s=>s.id===id);
                    if(!school && !['tbd','lca_unconfirmed'].includes(id))throw Error('Unknown school: '+id);
                    names[side]=school?school.name:(id==='tbd'?'TBD':'LCA');
                    if(id==='eastern')names[side]='Beaver Eastern';
                    state[side+'Logo']=school?await loadSchoolLogo(school):null;
                    $(side+'Name').value=names[side];
                    $(side+'Color').value=school?school.primary_color:'#526777';
                }
                return names;
            }''', game)
            page.select_option('#category', game['gender']+' BASKETBALL')
            page.fill('#date', label.upper())
            # Supplied times may be broadcast starts. Do not relabel them tip-off.
            page.fill('#time', game['time'])
            page.fill('#venue', game['event'] or ('AT '+names['home'].upper()))
            page.uncheck('#backplate')
            page.uncheck('#guides')
            page.uncheck('#logo-backdrops')
            page.evaluate('render()')
            geometry = page.evaluate('current.filter(l=>l.type==="text")')
            assert all(l['x']>=64 and l['x']+l['w']<=1856 and l['y']>=54 and l['y']+l['h']<=1026 for l in geometry)
            if args.template == 'hardwood':
                center = page.evaluate('''(()=>{const l=current.find(l=>l.name==='versus');const c=document.createElement('canvas').getContext('2d');c.font=`${l.weight} ${l.size}px ${l.font}`;c.textBaseline='top';const m=c.measureText(l.value);return [l.x+l.w/2,l.y+(m.actualBoundingBoxDescent-m.actualBoundingBoxAscent)/2]})()''')
                assert center == [960,540], center
            pending = game['away'] == 'lca_unconfirmed'
            status = 'OPPONENT NEEDS CONFIRMATION' if pending else ('TBD DETAILS' if game['away']=='tbd' or game['time']=='TIME TBD' else 'SUPPLIED SCHEDULE')
            stem = f"{game['number']:02d}_{game['date']}_{game['gender']}_{names['away']}_at_{names['home']}"
            stem = re.sub(r'[^a-zA-Z0-9_-]+', '_', stem)
            destination = output/'Needs confirmation' if pending else output
            for kind in ['png','jpg','gtzip']:
                folder=destination/kind.upper();folder.mkdir(parents=True, exist_ok=True)
                with page.expect_download() as result:
                    page.click(f'[data-export="{kind}"]')
                path=folder/(stem+'.'+kind);result.value.save_as(path)
                if kind=='gtzip':
                    with ZipFile(path) as z:
                        assert z.testzip() is None
                        doc=ET.fromstring(z.read('document.xml'))
                        for layer in geometry:
                            assert doc.find(f'.//TextBlock[@Name="{layer["name"]}"]').attrib['Text']==layer['value']
                else:
                    with Image.open(path) as im:
                        assert im.size==(1920,1080)
                        im.verify()
            raw=page.evaluate("$('preview').toDataURL('image/png')")
            title=f"{game['number']:02d} | {label} | {game['gender']} | {game['time']}"
            cards.append(f'<article><h2>{html.escape(title)}</h2><img src="{raw}"><p>{html.escape(status)}</p></article>')
            records.append({**game, 'away_name':names['away'], 'home_name':names['home'], 'status':status, 'file':stem})
            print(stem, status, flush=True)
        assert not errors, errors
        review=browser.new_page(viewport={'width':1600,'height':1000})
        review.set_content('<style>body{margin:0;padding:20px;background:#101720;color:white;font:16px Arial}main{display:grid;grid-template-columns:1fr 1fr;gap:18px}h1{font-size:26px}h2{font-size:17px;margin:12px}img{width:100%;display:block}article{background:#1b2938}p{margin:10px;color:#ffce8d}</style><h1>TMS Basketball | November 30–December 5, 2026</h1><main>'+''.join(cards)+'</main>')
        review.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
        review.screenshot(path=str(output/'Weekly preview.png'),full_page=True)
        browser.close()
    with (output/'Game index.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=records[0].keys());writer.writeheader();writer.writerows(records)
    (output/'validation.json').write_text(json.dumps({'games':len(records),'formats':['PNG','JPG','GTZIP'],'size':[1920,1080],'vs_center':[960,540],'browser_errors':errors},indent=2)+'\n',encoding='utf-8')


if __name__=='__main__':
    main()
