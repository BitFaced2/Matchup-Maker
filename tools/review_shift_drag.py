"""Check constrained drags, modifier transitions, boundaries and grouped undo."""
from playwright.sync_api import sync_playwright


def main():
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
        page=browser.new_page(viewport={'width':1500,'height':940})
        page.goto('http://127.0.0.1:8764');page.evaluate('MatchupBatch.initialized')
        page.select_option('#template-select','hardwood');page.check('#adjust-layout')
        r=page.locator('#layout-overlay').bounding_box()
        def point(x,y):return (r['x']+x*r['width']/1920,r['y']+y*r['height']/1080)
        def offset():return page.evaluate("layoutEditor.items.find(i=>i.name==='visitor_logo').offset")
        def expect(x,y):
            a=offset();assert abs(a[0]-x)<.1 and abs(a[1]-y)<.1,a
        def start():page.mouse.move(*point(414,540));page.mouse.down()
        def undo():
            page.mouse.up();page.keyboard.up('Shift');page.keyboard.press('Control+z');expect(0,0)
            assert page.locator('#layout-undo').is_disabled()
        page.keyboard.down('Shift');start()
        page.mouse.move(*point(444,550),steps=5);expect(30,0)
        page.mouse.move(*point(434,610),steps=5);expect(20,0)  # Axis must not flip.
        undo()
        page.keyboard.down('Shift');start()
        page.mouse.move(*point(422,570),steps=5);expect(0,30)
        page.mouse.move(*point(474,560),steps=5);expect(0,20)
        undo()
        start();page.mouse.move(*point(444,552),steps=5);expect(30,12)
        page.keyboard.down('Shift');expect(30,0)
        page.keyboard.up('Shift');expect(30,12)
        undo()
        # Drag left into the bounding limit while the vertical offset stays fixed.
        page.keyboard.down('Shift');start();page.mouse.move(*point(180,560),steps=10)
        item=page.evaluate("layoutEditor.items.find(i=>i.name==='visitor_logo')")
        assert abs(item['ink'][0]-item['region'][0])<.1
        assert item['offset'][1]==0
        undo()
        page.locator('#layout-overlay').press('Shift+ArrowRight');expect(10,0)
        page.keyboard.press('Control+z');expect(0,0)
        browser.close()
    print('Passed: horizontal/vertical locks, stable axis, mid-drag Shift press/release, boundaries, one-step undo and Shift-arrow nudges.')


if __name__=='__main__':main()
