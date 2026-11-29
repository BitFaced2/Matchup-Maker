"""Exercise real PSD downloads, independent composite decoding, and native type metadata."""
import base64
import io
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'exports/psd'


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe', headless=True)
        page = browser.new_page(viewport={'width': 1100, 'height': 900})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:8764')
        page.evaluate('window.templateReady')
        audits = []

        def check_export(key, plate=False):
            expected = page.evaluate('current.filter(l=>l.type==="text"&&l.value).map(l=>({value:l.value,size:l.size,align:l.align,weight:l.weight,font:l.font}))') if not plate else []
            # Export should exclude guides even when they are visible in the preview.
            clean = page.evaluate('(plate)=>T.draw(T.canvas(),current,{plate}).toDataURL("image/png")', plate)
            png = base64.b64decode(clean.split(',')[1])
            (OUT / (key + '.png')).write_bytes(png)
            with page.expect_download(timeout=60000) as info:
                page.click('[data-export="psd"]')
            download = info.value
            assert download.suggested_filename.endswith('.psd')
            assert download.failure() is None
            path = OUT / (key + '.psd')
            download.save_as(path)
            with Image.open(path) as psd, Image.open(io.BytesIO(png)) as original:
                assert psd.format == 'PSD' and psd.size == (1920, 1080)
                diff = ImageChops.difference(psd.convert('RGB'), original.convert('RGB'))
                assert max(hi for _, hi in diff.getextrema()) <= 1
            decoded = page.evaluate('''(data)=>{
                const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
                const d=agPsd.readPsd(bytes,{skipLayerImageData:true,skipCompositeImageData:true,skipThumbnail:true});
                return {names:d.children.map(l=>l.name),text:d.children.filter(l=>l.text).map(l=>({value:l.text.text.replace(/\\r$/,""),size:l.text.style.fontSize,align:l.text.paragraphStyle.justification,font:l.text.style.font.name})),bounds:d.children.map(l=>[l.left,l.top,l.right,l.bottom])};
            }''', base64.b64encode(path.read_bytes()).decode())
            assert decoded['names'][0] == 'Background'
            assert len(set(decoded['names'])) == len(decoded['names'])
            assert len(decoded['text']) == len(expected)
            for actual, wanted in zip(decoded['text'], expected):
                assert actual['value'] == wanted['value'], (key, actual, wanted)
                assert abs(actual['size'] - wanted['size']) < .001
                assert actual['align'] == wanted['align']
                assert actual['font'] == ('Impact' if wanted['font'] == 'Impact' else 'Arial-Black' if wanted['weight'] >= 900 else 'Arial-BoldMT' if wanted['weight'] >= 700 else 'ArialMT')
            if plate:
                assert decoded['names'] == ['Background']
            else:
                assert 'TMS logo' in decoded['names']
                assert 'Team colors and artwork' in decoded['names']
            assert all(0 <= x <= r <= 1920 and 0 <= y <= b <= 1080 for x, y, r, b in decoded['bounds'])
            audits.append({'file': path.name, 'layers': len(decoded['names']), 'editable_text': len(expected), 'merged_pixels_match': True})

        for key in page.evaluate('T.templates.map(t=>t.id)'):
            page.select_option('#template-select', key)
            page.check('#guides')
            check_export(key)
        page.check('#backplate')
        check_export('backplate', plate=True)
        page.uncheck('#backplate')
        page.fill('#awayName', 'WASHINGTON COURT HOUSE')
        page.fill('#homeName', 'St. Mary’s & Notre-Dame')
        page.fill('#venue', '')
        page.evaluate('state.awayLogo=null;render()')
        check_export('custom')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors, errors
        (OUT / 'validation.json').write_text(json.dumps(audits, indent=2), encoding='utf-8')
        browser.close()
    print(f'{len(audits)} PSD exports passed: composite pixels, native text, layer order, guides, backplate, long names, Unicode, and missing-logo fallback.')


if __name__ == '__main__':
    if '--compare-photoshop' in sys.argv:
        audits = json.loads((OUT / 'validation.json').read_text(encoding='utf-8'))
        for audit in audits:
            key = Path(audit['file']).stem
            with Image.open(OUT / (key + '-photoshop.png')) as native, Image.open(OUT / (key + '.png')) as preview:
                assert native.size == preview.size == (1920, 1080)
                difference = ImageChops.difference(native.convert('RGB'), preview.convert('RGB'))
                error = sum(ImageStat.Stat(difference).mean) / 3
                assert error < 1, (key, error)
                print(f'{key}: Photoshop regenerated-text mean pixel error {error:.3f}/255')
    else:
        main()
