"""Check the real Web Audio output graph before and after toggling silence."""
import sys
from shutil import which
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page()
    page.set_default_timeout(3500)
    page.add_init_script("""()=>{
      const connect=AudioNode.prototype.connect
      AudioNode.prototype.connect=function(to,...args) {
        if(to===this.context.destination) {
          const tap=this.context.createAnalyser()
          connect.call(this,tap)
          window.peak=()=>{
            const a=new Float32Array(tap.fftSize)
            tap.getFloatTimeDomainData(a)
            return Math.max(...a.map(Math.abs))
          }
        }
        return connect.call(this,to,...args)
      }
    }""".replace('()=>{','{',1))
    page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8123/brasas/')
    assert page.locator('#new').count()
    page.click('#new')
    page.wait_for_function('window.peak && peak()>.005')
    print('Pico de audio',page.evaluate('peak()'))
    page.keyboard.press('Escape')
    page.click('#settingsPause')
    page.click('#muted')
    page.wait_for_timeout(600)
    assert page.evaluate('peak()')<.0001
    page.click('#muted')
    page.wait_for_function('peak()>.005')
    print('Silenciar y reactivar OK')
    browser.close()
