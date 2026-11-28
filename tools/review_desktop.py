"""Check a running packaged app with MATCHUP_MAKER_DEBUG_PORT=9225."""
from pathlib import Path
import json
import time
import zipfile
from PIL import Image
from playwright.sync_api import sync_playwright
from pywinauto import Desktop

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'exports/desktop' / time.strftime('%Y%m%d-%H%M%S')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.connect_over_cdp('http://127.0.0.1:9225')
        page = browser.contexts[0].pages[0]
        page.evaluate('window.templateReady')
        page.wait_for_function('window.pywebview && window.pywebview.api')
        saved = page.evaluate('window.pywebview.api.get_template()')
        assert page.input_value('#template-select') == saved
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        # Restore WebView2's native handler; CDP testing intercepts downloads otherwise.
        browser.new_browser_cdp_session().send('Browser.setDownloadBehavior', {'behavior': 'default'})
        for key in page.evaluate('T.templates.map(t=>t.id)'):
            page.select_option('#template-select', key)
            assert page.evaluate('document.documentElement.scrollHeight<=innerHeight')
            assert page.evaluate('document.getElementById("preview").width') == 1920
        for kind in ['png', 'jpg', 'gtzip', 'psd']:
            page.click(f'[data-export="{kind}"]')
            dialog = Desktop(backend='win32').window(title='Save As', class_name='#32770')
            dialog.wait('visible', timeout=15)
            destination = OUT / ('native-spotlight.' + kind)
            dialog.child_window(class_name='Edit', found_index=0).set_edit_text(str(destination))
            dialog.child_window(title='&Save', class_name='Button').click()
            dialog.wait_not('visible', timeout=15)
            for _ in range(100):
                if destination.exists() and destination.stat().st_size:
                    break
                time.sleep(.1)
            if kind == 'gtzip':
                with zipfile.ZipFile(destination) as archive:
                    assert archive.testzip() is None
                    assert 'document.xml' in archive.namelist()
            else:
                with Image.open(destination) as image:
                    assert image.size == (1920, 1080)
            print(f'Native {kind} export: {destination.stat().st_size} bytes', flush=True)
        page.click('[data-export="png"]')
        dialog = Desktop(backend='win32').window(title='Save As', class_name='#32770')
        dialog.wait('visible', timeout=15)
        dialog.child_window(title='Cancel', class_name='Button').click()
        dialog.wait_not('visible', timeout=15)
        page.select_option('#template-select', saved)
        page.screenshot(path=str(OUT / 'app.png'))
        assert not errors, errors
        (OUT / 'validation.json').write_text(json.dumps({'templates': 10, 'formats': ['png', 'jpg', 'gtzip', 'psd'], 'native_save_cancel': True, 'template_restored': saved, 'errors': errors}, indent=2))
    print('Packaged-window checks passed.')


if __name__ == '__main__':
    main()
