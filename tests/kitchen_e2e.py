"""Optional browser smoke test: python tests/kitchen_e2e.py [--phone] [--veg|--shrimp] [--large] [--hd]."""
from pathlib import Path
import sys, tempfile
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
phone='--phone' in sys.argv
veg='--veg' in sys.argv
large='--large' in sys.argv
shrimp='--shrimp' in sys.argv
shots=Path(tempfile.mkdtemp(prefix='dumpling-'))
print('screens:', shots,flush=True)
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--disable-background-timer-throttling'])
    page=browser.new_page(viewport={'width':390,'height':844} if phone else {'width':1568,'height':700} if large else {'width':1366,'height':720},has_touch=phone)
    page.set_default_timeout(22000)
    page.on('pageerror',lambda e:(errors.append(str(e)),print(e.stack,flush=True)))
    page.on('console',lambda m:print(m.text[:470],flush=True) if m.type=='error' else None)
    high='true' if '--hd' in sys.argv else 'false'
    page.add_init_script("localStorage.setItem('dongzhi-kitchen-v1',JSON.stringify({sound:false,high:"+high+",motion:false}));")
    page.goto((root/'index.html').as_uri())
    def wait(expr):page.wait_for_function(expr)
    def mode(m):
        wait(f'document.querySelector("#kitchen").dataset.mode==="{m}"')
        print(m,flush=True)
    def shot(name):
        page.screenshot(path=shots/(name+'.png'))
    def click(sel):
        l=page.locator(sel)
        if phone:l.tap()
        else:l.click()
    def act(name):click(f'[data-do="{name}"]')
    def go(m):
        act('next');mode(m)
    def enabled():return page.locator('#actions [data-do=next]').is_enabled()
    def work(n):
        page.evaluate("n=>{for(let j=0;j<n;j++)document.querySelector('#actions [data-do=work]').click()}",n)
    def settled():wait('document.querySelector("[data-source=water]").disabled===false')
    def transfer(kind,drag=False):
        sel=f'[data-source={kind}]';settled()
        if drag:
            box=page.locator(sel).bounding_box();page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2);page.mouse.down()
            page.mouse.move(page.viewport_size['width']/2,page.viewport_size['height']*.49,steps=3);page.mouse.up()
        else:
            click(sel);act('pour')
        wait('!document.querySelector(".source.loaded")')
    try:
        mode('recipe');page.wait_for_timeout(600);shot('recipe')
        if veg:click('[data-recipe="1"]')
        elif shrimp:click('[data-recipe="2"]')
        if large:act('more');act('more')
        go('chop');shot('chop');work(33);assert enabled();shot('minced');go('mix');work(6);go('gather');page.wait_for_timeout(650);shot('gather')
        transfer('flour',not phone);shot('flour');assert not enabled()
        transfer('water');transfer('water');shot('wet');go('blend');work(6);assert not enabled()
        act('adjust');mode('gather');transfer('flour')
        if large:
            for j in range(3):transfer('flour');transfer('water')
        shot('balanced');go('blend');work(6);go('knead');wait('!document.querySelector("#actions [data-do=work]").disabled');work(10);shot('knead')
        go('rope');work(7);shot('rope');go('divide');work(15);shot('divide')
        go('thin');work(6);shot('thin');go('dice');work(10);shot('dice')
        if phone and not large:
            go('thin');work(6);go('dice');work(9);go('roll')
        else:
            act('repeatCuts');mode('roll')
        work(5);shot('roll');go('fill');work(7)
        wait('!document.querySelector("#actions [data-do=next]").disabled')
        shot('fill');go('seal');page.locator('[data-seam="0"]').wait_for();shot('seal')
        for i in range(5):click(f'[data-seam="{i}"]')
        shot('sealed');go('roll');act('batch');mode('stock');shot('stock')
        if large:act('nextTray');shot('stock2');act('prevTray')
        act('inspect');page.locator('#dialog .dialog-buttons [data-do=close]').click()
        go('ready');assert not enabled();shot('cold')
        for pot in range(2 if large else 1):
            act('ignite');go('cook');act('work');page.wait_for_timeout(1150);shot('sunk'+str(pot))
            for i in range(2 if veg else 3):
                wait('document.querySelector("#overlay").classList.contains("needs-water")')
                assert not enabled();shot('boil'+str(i)+'-'+str(pot));transfer('water')
            go('ready' if large and not pot else 'end')
        if large:act('nextTray');shot('end2');act('prevTray')
        shot('end');assert not errors,errors
        assert '破了' not in page.locator('#results').inner_text()
        print(page.locator('#results').inner_text(),flush=True)
        act('fresh');mode('recipe')
    except Exception:
        print(page.locator('body').inner_text()[:1000],flush=True);shot('err');raise
    finally:browser.close()
