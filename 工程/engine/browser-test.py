"""Integration checks for the generated offline studio. Use an isolated Edge context."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
base=Path(__file__).resolve().parents[2]
temp=base/'work'/'studio-qa'
temp.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    br=p.chromium.launch(channel='msedge',headless=True,args=['--disable-gpu'])
    t=br.new_page(offline=True,viewport={'width':1360,'height':860})
    t.set_default_timeout(15000)
    errors=[]
    t.on('pageerror',lambda e:(errors.append(str(e)),print('ERROR',e)))
    t.on('console',lambda m:print(m.text[:180]) if m.type=='error' else None)
    t.goto((base/'代码画室.html').as_uri())
    t.screenshot(path=temp/'studio.png')
    assert not errors
    print(t.inner_text('#status'), t.inner_text('#readout'))
    with t.expect_download() as dl:t.click('#psd')
    dl.value.save_as(temp/'studio.psd')
    assert (temp/'studio.psd').read_bytes()[:4]==b'8BPS'
    t.click('#prev');t.click('#next')
    t.click('#play');t.wait_for_timeout(450);t.click('#play')
    print('play',t.inner_text('#readout'))
    t.click('#end')
    t.locator('#swatches input').nth(3).evaluate("""n=>{n.value='#ff008f'; n.dispatchEvent(new Event('input')); n.dispatchEvent(new Event('change'))}""")
    print('palette',t.inner_text('#status'))
    t.click('#undo')
    t.click('.layer button >> nth=0');print('hidden',t.inner_text('#status'))
    t.click('#undo')
    t.select_option('#doc','blank')
    t.click('#add')
    b=t.locator('#viewport').bounding_box()
    x,y=b['x']+b['width']/2,b['y']+b['height']/2
    t.mouse.move(x-140,y);t.mouse.down();t.mouse.move(x+140,y+50,steps=18);t.mouse.up()
    assert t.inner_text('#readout')=='1 / 1'
    t.click('#undo');assert t.inner_text('#readout')=='0 / 0'
    t.click('#redo');assert t.inner_text('#readout')=='1 / 1'
    with t.expect_download() as dl:t.click('#save')
    doc=temp/'saved.json';dl.value.save_as(doc)
    assert len(json.loads(doc.read_text('utf8'))['strokes'])==1
    t.set_input_files('#file',doc)
    t.locator('#doc option').nth(4).wait_for(state='attached')
    with t.expect_download() as dl:t.click('#png')
    dl.value.save_as(temp/'saved.png')
    t.set_input_files('#refFile',temp/'saved.png')
    t.locator('#surface img').wait_for(state='visible')
    assert t.inner_text('#readout')=='0 / 0'
    with t.expect_download() as dl:t.click('#save')
    dl.value.save_as(temp/'no-reference.json')
    assert 'blob:' not in (temp/'no-reference.json').read_text('utf8')
    with t.expect_download() as dl:t.click('#png')
    dl.value.save_as(temp/'no-reference.png')
    # Read the downloaded bytes back through the browser's PNG decoder.
    def white_png(name):
        import base64
        data=base64.b64encode((temp/name).read_bytes()).decode('ascii')
        return t.evaluate("""async src=>{
            const im=new Image()
            im.src='data:image/png;base64,'+src
            await im.decode()
            const c=document.createElement('canvas')
            c.width=im.width;c.height=im.height
            const ctx=c.getContext('2d')
            ctx.drawImage(im,0,0)
            return ctx.getImageData(0,0,c.width,c.height).data.every(v=>v===255)
        }""",data)
    assert white_png('no-reference.png')
    assert not white_png('saved.png')
    t.click('#brushMenu')
    assert t.locator('#cards button').count()==30
    t.screenshot(path=temp/'brushes.png')
    t.click('#filters button >> nth=3')
    t.click('#cards [data-preset=bundle]')
    assert t.input_value('#preset')=='bundle'
    t.click('#advanced summary')
    with t.expect_download() as dl:t.click('#saveBrush')
    brush=temp/'bundle.brush.json'
    dl.value.save_as(brush)
    t.select_option('#preset','hair')
    t.set_input_files('#brushFile',brush)
    t.get_by_text('已载入 发束排线').wait_for()
    assert t.input_value('#preset')=='bundle'
    t.click('#advanced summary')
    t.select_option('#doc','blank')
    t.click('[data-tool=oval]')
    t.select_option('#fillStyle','vertical')
    t.mouse.move(x-78,y-90);t.mouse.down();t.mouse.move(x+78,y+90,steps=10);t.mouse.up()
    t.click('#lock')
    t.click('[data-tool=line]')
    t.mouse.move(x-150,y-60);t.mouse.down();t.mouse.move(x+150,y+60,steps=7);t.mouse.up()
    t.click('#add')
    t.select_option('#clipTo',index=1)
    t.click('[data-tool=box]')
    t.select_option('#fillStyle','mask')
    t.mouse.move(x-70,y-30);t.mouse.down();t.mouse.move(x+70,y+30,steps=5);t.mouse.up()
    t.locator('#clearMask').wait_for()
    t.click('#advanced summary');t.check('#symmetry')
    t.mouse.move(x-80,y-12);t.mouse.down();t.mouse.move(x-7,y+40,steps=10);t.mouse.up()
    t.click('#clearMask')
    assert t.inner_text('#readout')=='5 / 5',t.inner_text('#readout')
    with t.expect_download() as dl:t.click('#save')
    dl.value.save_as(temp/'tools.json')
    saved=json.loads((temp/'tools.json').read_text('utf8'))
    assert saved['layers'][-1]['clipTo']==saved['layers'][-2]['id']
    assert saved['strokes'][-1]['clip'] and saved['strokes'][-3]['lockAlpha']
    t.select_option('#doc','harbor')
    assert t.inner_text('#readout')=='434 / 434'
    t.click('#adjust summary')
    t.locator('#hue').evaluate("n=>{n.value='100'; n.dispatchEvent(new Event('input')); n.dispatchEvent(new Event('change'))}")
    assert '重绘 1 层' in t.inner_text('#status')
    t.click('#resetColor')
    t.click('#adjust summary')
    t.select_option('#doc','lock')
    assert t.inner_text('#readout')=='4 / 4'
    t.click('.group .folder')
    assert not t.is_visible('.layer')
    t.click('#readout')
    assert t.inner_text('#layerID')=='light' and t.is_visible('.layer')
    t.click('.group .icon')
    assert t.locator('.layer').first.evaluate('e=>e.style.opacity')=='0.5'
    t.click('#undo')
    assert t.locator('.layer').first.evaluate('e=>e.style.opacity')=='1'
    t.select_option('#doc','luna')
    t.locator('#regions').select_option(label='虹膜')
    t.locator('#surface canvas').nth(2).wait_for(state='attached')
    t.screenshot(path=temp/'iris.png')
    t.click('#fit')
    t.set_viewport_size({'width':390,'height':780})
    t.wait_for_timeout(150)
    t.screenshot(path=temp/'phone.png')
    t.click('#layerMenu');assert t.is_visible('#right')
    assert not errors,errors
    t.set_viewport_size({'width':1360,'height':860})
    # Open a standalone export with just one custom document and a blank canvas.
    import subprocess
    custom=temp/'custom.html'
    subprocess.run(['node',str(base/'工程'/'engine'/'studio.js'),str(temp/'tools.json'),str(custom)],check=True)
    t.goto(custom.as_uri())
    assert t.locator('#doc option').count()==2
    assert t.input_value('#doc')=='project' and t.inner_text('#readout')=='5 / 5'
    with t.expect_download() as dl:t.click('#save')
    dl.value.save_as(temp/'roundtrip.json')
    assert json.loads((temp/'roundtrip.json').read_text('utf8'))==saved
    assert not errors,errors
    br.close()
