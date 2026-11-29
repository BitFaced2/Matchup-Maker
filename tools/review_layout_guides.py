"""Verify temporary center guides, deselection, re-selection and clean exports."""
from pathlib import Path
from playwright.sync_api import sync_playwright


def main():
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
        page=browser.new_page(viewport={'width':1500,'height':940})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8764');page.evaluate('window.templateReady')
        page.select_option('#template-select','hardwood');page.check('#adjust-layout')
        def overlay_clear():
            return page.evaluate("!document.getElementById('layout-overlay').getContext('2d').getImageData(0,0,1920,1080).data.some(v=>v)")
        assert overlay_clear()
        rect=page.locator('#layout-overlay').bounding_box()
        def point(x,y):return (rect['x']+x*rect['width']/1920,rect['y']+y*rect['height']/1080)
        clean=page.evaluate("document.getElementById('preview').toDataURL()")
        page.mouse.click(*point(414,540))
        assert page.input_value('#layout-element')=='visitor_logo'
        assert not overlay_clear()
        assert page.evaluate("layoutEditor.items.find(i=>i.name==='visitor_logo').center")==[414,540]
        # A long section through the middle of the logo now contains a ghost center axis.
        assert page.evaluate("document.getElementById('layout-overlay').getContext('2d').getImageData(413,350,3,100).data.some(v=>v)")
        assert page.evaluate("document.getElementById('preview').toDataURL()" )==clean
        page.mouse.click(*point(960,300))
        assert overlay_clear() and page.input_value('#layout-element')==''
        assert page.locator('#layout-x').is_disabled()
        page.locator('#layout-overlay').press('ArrowRight')
        assert page.evaluate("layoutEditor.items.find(i=>i.name==='visitor_logo').offset")==[0,0]
        # Re-rendering after deselection must not silently select the first element again.
        page.fill('#venue','TEST VENUE')
        assert overlay_clear()
        page.mouse.move(*point(414,540));page.mouse.down();page.mouse.move(*point(440,550),steps=4)
        assert not overlay_clear()
        Path('exports/layout').mkdir(parents=True,exist_ok=True)
        page.screenshot(path='exports/layout/center-guides.png')
        page.mouse.up();page.keyboard.press('Control+z')
        assert page.evaluate("layoutEditor.items.find(i=>i.name==='visitor_logo').offset")==[0,0]
        page.locator('.preview-heading').click()
        assert overlay_clear()
        page.select_option('#layout-element','competition')
        assert not overlay_clear()
        assert not errors,errors
        browser.close()
    print('Passed: ghost center axes, clean preview, empty-space deselection, disabled nudges, re-render, re-selection, drag and undo.')


if __name__=='__main__':main()
