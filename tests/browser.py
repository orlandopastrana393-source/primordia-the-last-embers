"""Smoke test actual browser input and the public UI with a loopback static server."""
import argparse
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('--url',default='http://127.0.0.1:8123/brasas/')
parser.add_argument('--out',type=Path,default=Path('/tmp/primordia'))
parser.add_argument('--mobile',action='store_true')
args=parser.parse_args()
args.out.mkdir(exist_ok=True,parents=True)
def snap(page,name):
    page.screenshot(path=args.out/(('movil-' if args.mobile else '')+name+'.png'))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(viewport={'width':844,'height':390} if args.mobile else {'width':1440,'height':810},has_touch=args.mobile,is_mobile=args.mobile)
    page.set_default_timeout(4500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda msg:print(msg.text) if msg.type=='error' else None)
    assert page.goto(args.url).ok
    assert page.locator('canvas').count(), 'el juego no ofrece un lienzo'
    page.wait_for_selector('#new:enabled')
    page.wait_for_timeout(400)
    snap(page,'portada')
    page.locator('#new').click()
    page.wait_for_selector('#hud:visible')
    page.wait_for_timeout(1100)
    snap(page,'puente')
    assert page.locator('#health').get_attribute('aria-valuenow')=='100'
    if args.mobile:
        assert page.locator('#touch').is_visible()
        page.tap('[data-action="jump"]')
        page.wait_for_timeout(100)
        snap(page,'salto')
        page.tap('#pause')
    else:
        assert not page.locator('#touch').is_visible()
        page.keyboard.down('KeyD')
        page.wait_for_timeout(520)
        page.keyboard.up('KeyD')
        page.wait_for_selector('#prompt:visible')
        page.keyboard.press('KeyE')
        page.wait_for_selector('#notice:visible')
        page.keyboard.press('KeyI')
        page.wait_for_selector('#bag:visible')
        snap(page,'inventario')
        page.keyboard.press('Escape')
        page.keyboard.press('Escape')
    page.wait_for_selector('#pausePanel:visible')
    snap(page,'pausa')
    page.locator('#settingsPause').click()
    page.wait_for_selector('#options:visible')
    snap(page,'ajustes')
    page.reload()
    page.wait_for_selector('#continue:visible')
    page.locator('#continue').click()
    page.wait_for_selector('#hud:visible')
    assert not errors, errors
    print('OK', 'mobile' if args.mobile else 'desktop', page.title())
    browser.close()
