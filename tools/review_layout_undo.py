"""Exercise layout history through real user inputs, including native text undo."""
from playwright.sync_api import sync_playwright


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe', headless=True)
        page = browser.new_page(viewport={'width': 1500, 'height': 940})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:8764')
        page.evaluate('window.templateReady')
        page.select_option('#template-select', 'hardwood')
        page.check('#adjust-layout')
        def offset():
            return page.evaluate("layoutEditor.items.find(i=>i.name==='visitor_logo').offset")
        def nudge():
            page.select_option('#layout-element', 'visitor_logo')
            page.locator('#layout-overlay').press('ArrowRight')
        rect = page.locator('#layout-overlay').bounding_box()
        sx, sy = rect['width']/1920, rect['height']/1080
        page.mouse.move(rect['x']+414*sx, rect['y']+540*sy)
        page.mouse.down()
        page.mouse.move(rect['x']+444*sx, rect['y']+560*sy, steps=12)
        page.mouse.up()
        assert abs(offset()[0]-30)<.1
        page.keyboard.press('Control+z')
        assert offset()==[0,0]
        assert page.locator('#layout-undo').is_disabled()  # Entire drag = one step.
        nudge()
        page.fill('#layout-x','12')
        page.locator('#layout-x').press('Control+z')  # Commit + undo numeric edit.
        assert offset()==[1,0]
        page.click('#layout-reset-all')
        assert offset()==[0,0]
        page.click('#layout-undo')
        assert offset()==[1,0]
        page.click('#layout-reset')
        assert offset()==[0,0]
        page.keyboard.press('Control+z')
        assert offset()==[1,0]
        page.select_option('#template-select','courtline')
        assert page.locator('#layout-undo').is_disabled()
        nudge()
        page.keyboard.press('Control+z')
        assert offset()==[0,0]
        page.select_option('#template-select','hardwood')
        assert offset()==[1,0]
        page.locator('#awayName').focus()
        page.locator('#awayName').press('End')
        page.keyboard.type(' TEST')
        page.keyboard.press('Control+z')
        assert page.input_value('#awayName').startswith('Jackson') and page.input_value('#awayName')!='Jackson TEST'
        assert offset()==[1,0]  # Text undo must not consume layout history.
        page.uncheck('#adjust-layout')
        page.keyboard.press('Control+z')
        assert offset()==[0,0]  # Available outside editing mode.
        page.check('#adjust-layout')
        nudge()
        page.click('#layout-reset-all')
        page.wait_for_timeout(250)
        page.reload();page.evaluate('window.templateReady')
        assert offset()==[0,0]
        assert not errors, errors
        browser.close()
    print('Passed: grouped drag undo, nudges, numeric edits, both resets, template isolation, text undo and saved defaults.')


if __name__=='__main__':
    main()
