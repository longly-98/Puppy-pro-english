"""Kiểm cơ chế cập nhật: bản web offline + lên bản mới, và luồng tải bản mới của vỏ native (giả lập)."""
import http.server, json, os, shutil, subprocess, tempfile, threading, functools, hashlib
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T=tempfile.mkdtemp(); shutil.copytree(R+'/www',T+'/www'); os.makedirs(T+'/scripts'); shutil.copy(R+'/scripts/release.py',T+'/scripts/')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=T+'/www')); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://localhost:{srv.server_port}/index.html'
def signup(pg):
    pg.fill('[name=u]','lan'); pg.fill('[name=p]','123456'); pg.click('form .btn'); pg.click('.sheet .btn'); pg.click('[data-l=A1]'); pg.click('.wrap>.btn'); pg.wait_for_selector('.tabs')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
    cx=b.new_context(viewport=dict(width=390,height=844)); pg=cx.new_page(); pg.goto(U); signup(pg); pg.evaluate("navigator.serviceWorker.ready.then(()=>1)"); pg.wait_for_timeout(800)
    cx.set_offline(True); pg.reload(); pg.wait_for_selector('.tabs'); print('mở lại khi mất mạng: đạt'); assert pg.evaluate("document.fonts.load('20px Baloo').then(f=>f.length)")>0; cx.set_offline(False)
    subprocess.run(['python3',T+'/scripts/release.py','9.9.9','Thử'],check=True,stdout=subprocess.DEVNULL)
    pg.evaluate("play([{t:'speak',en:'She works in a bank.',vi:'x'}],{title:'x',onEnd(){}})"); pg.fill('[data-d]','she work in a bank'); pg.screenshot(path='/tmp/shots/31-micro-ban-phim.png'); pg.click('[data-dg]'); pg.wait_for_selector('.foot.ok'); assert 'âm cuối' in pg.inner_text('.foot'); print('nói bằng micro bàn phím: đạt'); pg.evaluate("document.querySelector('.play').remove();playing=null;render()")
    pg.evaluate("P.xp=77;save();updateSheet(true)"); pg.wait_for_selector('[data-go]:not([hidden])'); pg.click('[data-go]'); pg.wait_for_function("typeof VER!=='undefined'&&VER.name==='9.9.9'&&document.querySelector('.tabs')"); assert pg.evaluate('P.xp')==77; print('web lên bản mới, giữ tiến độ: đạt')
    # vỏ native giả lập
    STUB="window.__m=[];window.PuppyNative={call(s){const m=JSON.parse(s);__m.push(m);if(m.c==='caps')setTimeout(()=>__native({ev:'caps',tts:true,stt:true,os:'android',shell:2}),1)}};"
    cx=b.new_context(viewport=dict(width=390,height=844)); cx.add_init_script(STUB); pg=cx.new_page(); state={'bad':False}
    def serve(rt):
        f=rt.request.url.split('/www/')[1].split('?')[0]; d=open(T+'/www/'+f,'rb').read()
        if f=='app.js' and state['bad']: d+=b'//x'
        rt.fulfill(body=d,headers={'access-control-allow-origin':'*'})
    cx.route('https://raw.githubusercontent.com/**',serve); pg.goto('file://'+R+'/www/index.html'); signup(pg)
    state['bad']=True; pg.evaluate("updateSheet(true)"); pg.wait_for_selector('[data-go]:not([hidden])'); pg.screenshot(path='/tmp/shots/30-cap-nhat.png'); pg.click('[data-go]'); pg.wait_for_function("document.querySelector('[data-m]').textContent.includes('đang được phát hành')"); assert not pg.evaluate("__m.some(m=>m.c.startsWith('up'))"); print('tệp sai mã kiểm bị từ chối: đạt')
    state['bad']=False; pg.click('[data-go]'); pg.wait_for_function("__m.some(m=>m.c==='upCommit')"); m=pg.evaluate("__m.filter(m=>m.c.startsWith('up'))"); names={x['name'] for x in m if x['c']=='upFile'}; want=set(json.load(open(T+'/www/update.json'))['files']); assert names==want and m[0]['c']=='upBegin' and m[-1]['v']==json.load(open(T+'/www/update.json'))['v']; assert pg.evaluate("__m.some(m=>m.c==='booted')"); print('native nhận đủ',len(names),'tệp: đạt'); b.close()
