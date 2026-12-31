"""Kiểm cơ chế cập nhật: bản web offline + lên bản mới, và luồng tải bản mới của vỏ native (giả lập)."""
import http.server, json, os, shutil, subprocess, tempfile, threading, functools, hashlib
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T=tempfile.mkdtemp(); shutil.copytree(R+'/www',T+'/www'); os.makedirs(T+'/scripts'); shutil.copy(R+'/scripts/release.py',T+'/scripts/')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=T+'/www')); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://localhost:{srv.server_port}/index.html'
def signup(pg):
    pg.fill('[name=u]','lan'); pg.fill('[name=p]','123456'); pg.click('form .btn'); pg.click('.sheet .btn'); pg.click('[data-l=A1]'); pg.click('.wrap>.btn'); pg.wait_for_selector('.tabs')
def ctx_(b,**k):
    c=b.new_context(**k); c.add_init_script('window.PP_FAST=1'); return c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
    cx=ctx_(b,viewport=dict(width=390,height=844)); pg=cx.new_page(); pg.goto(U); signup(pg); pg.evaluate("navigator.serviceWorker.ready.then(()=>1)"); pg.wait_for_timeout(800)
    cx.set_offline(True); pg.reload(); pg.wait_for_selector('.tabs'); print('mở lại khi mất mạng: đạt'); assert pg.evaluate("document.fonts.load('20px Baloo').then(f=>f.length)")>0; cx.set_offline(False)
    subprocess.run(['python3',T+'/scripts/release.py','9.9.9','Thử'],check=True,stdout=subprocess.DEVNULL)
    pg.evaluate("P.xp=77;save();updateSheet(true)"); pg.wait_for_selector('[data-go]:not([hidden])'); pg.click('[data-go]'); pg.wait_for_function("typeof VER!=='undefined'&&VER.name==='9.9.9'&&document.querySelector('.tabs')"); assert pg.evaluate('P.xp')==77; print('web lên bản mới, giữ tiến độ: đạt')
    # iPhone web app: micro tự bật ngay sau câu mẫu, không cắt ngang lượt nghe
    FAKE='''window.__l=[];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],cancel(){},speak(u){__l.push('say');setTimeout(()=>u.onend(),30)}}});window.SpeechSynthesisUtterance=function(t){this.text=t};
    window.webkitSpeechRecognition=function(){this.start=()=>{__l.push('start');setTimeout(()=>{const q=(window.__q||[]).shift()||'she works in a bank',r=[{transcript:q}];r.isFinal=true;this.onresult({results:[r]});setTimeout(()=>this.onend(),40)},30)};this.stop=()=>__l.push('stop');this.abort=()=>__l.push('abort')};window.SpeechRecognition=undefined;'''
    c2=ctx_(b,viewport=dict(width=390,height=844),user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/27.0 Mobile/15E148 Safari/604.1'); c2.add_init_script(FAKE); q=c2.new_page(); er=[]; q.on('pageerror',lambda e:er.append(str(e))); q.goto(U); signup(q)
    q.evaluate("window.__l=[];window.__q=['banana','she work in a bank'];play([{t:'speak',en:'She works in a bank.',vi:'x'}],{title:'x',onEnd(){}})"); q.wait_for_selector('.foot.ok'); l=q.evaluate('__l'); assert l==['say','start','say','start'],l; q.evaluate("document.querySelector('.play').remove();playing=null;render()")
    q.evaluate("window.__l=[];window.__q=UNITS[0].d.t.map(t=>t[2][0]);talk(UNITS[0],true)"); q.wait_for_timeout(60); q.screenshot(path='/tmp/shots/32-tu-noi.png'); q.wait_for_selector('.play h1',timeout=15000); l=q.evaluate('__l'); assert l[:8]==['say','start']*4 and 'abort' not in l and 'stop' not in l,l; assert not er,er; print('iPhone: cả cuộc trò chuyện bằng giọng nói, không chạm tay: đạt')
    # sao lưu GitHub (giả lập): bật, tự gửi, mất sạch dữ liệu rồi lấy lại
    G={}; seen=[]; TOK='ghp_'+'a'*36
    def gh(rt):
        rq=rt.request; h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
        if rq.method=='OPTIONS': return rt.fulfill(status=204,headers=h)
        if rq.headers.get('authorization')!='Bearer '+TOK: return rt.fulfill(status=401,body='{}',headers=h)
        seen.append(rq.method); d=json.loads(rq.post_data or '{}')
        if rq.method in('POST','PATCH'): assert d.get('public') is not True; G['c']=d['files']['puppy-pro.json']['content']
        g=dict(id='g1',files={'puppy-pro.json':dict(content=G.get('c'),truncated=False)}); rt.fulfill(body=json.dumps([g] if '?' in rq.url and G else [] if '?' in rq.url else g),headers=h)
    c3=ctx_(b,viewport=dict(width=393,height=852)); c3.route('https://api.github.com/**',gh); g=c3.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.goto(U); signup(g); g.evaluate("P.xp=50;P.done['a1-1']=[3,3,3,3,3];save();render()"); g.wait_for_selector('[data-bk]'); g.click('[data-bk]'); g.screenshot(path='/tmp/shots/33-sao-luu.png')
    g.fill('[name=t]','ghp_'+'b'*36); g.click('form .btn'); g.wait_for_function("document.querySelector('.sheet .err').textContent.includes('không nhận')"); g.fill('[name=t]',TOK); g.click('form .btn'); g.wait_for_selector('[data-now]'); assert json.loads(G['c'])['data']['xp']==50 and 'hash' not in G['c'] and TOK not in G['c']
    g.click('.sheet [data-c]'); n_=len(seen); g.evaluate('gain(5,1);gain(5,1);gain(20,1)'); g.wait_for_timeout(1500); assert len(seen)==n_,'gửi quá sớm'; g.evaluate('Cloud.idle=300;Cloud.gap=0;for(let i=0;i<8;i++)Cloud.soon()'); g.wait_for_timeout(1500); assert len(seen)==n_+1,'phải gom thành một lần'; assert json.loads(G['c'])['data']['xp']==80,'tự gửi'
    g.evaluate("localStorage.clear()"); g.reload(); g.fill('[name=u]','lan2'); g.fill('[name=p]','123456'); g.click('form .btn'); g.click('.sheet .btn'); g.click('[data-rs]'); g.fill('[name=t]',TOK); g.click('.sheet form .btn'); g.wait_for_selector('.v-home'); assert g.evaluate("P.xp===80&&isDone('a1-1')"); assert not er,er; print('mất dữ liệu rồi lấy lại từ GitHub: đạt')
    # vỏ native giả lập
    STUB="window.__m=[];window.PuppyNative={call(s){const m=JSON.parse(s);__m.push(m);if(m.c==='caps')setTimeout(()=>__native({ev:'caps',tts:true,stt:true,os:'android',shell:2}),1)}};"
    cx=ctx_(b,viewport=dict(width=390,height=844)); cx.add_init_script(STUB); pg=cx.new_page(); state={'bad':False}
    def serve(rt):
        f=rt.request.url.split('/www/')[1].split('?')[0]; d=open(T+'/www/'+f,'rb').read()
        if f=='app.js' and state['bad']: d+=b'//x'
        rt.fulfill(body=d,headers={'access-control-allow-origin':'*'})
    cx.route('https://raw.githubusercontent.com/**',serve); pg.goto('file://'+R+'/www/index.html'); signup(pg)
    # chưa đăng nhập vẫn được báo, không mất chữ đang gõ, bấm là cập nhật được
    cy=ctx_(b,viewport=dict(width=390,height=844)); cy.add_init_script(STUB); cy.route('https://raw.githubusercontent.com/**',serve); lo=cy.new_page(); lo.goto('file://'+R+'/www/index.html'); lo.fill('[name=u]','dang_go'); lo.wait_for_selector('.auth .upb',timeout=9000); assert '9.9.9' in lo.inner_text('.upb') and lo.input_value('[name=u]')=='dang_go'; lo.screenshot(path='/tmp/shots/34-bao-khi-chua-dang-nhap.png'); lo.click('[data-go=in]'); assert lo.locator('.auth .upb').count()==1; lo.click('.upb'); lo.click('[data-go]:not([hidden]).btn >> visible=true >> nth=-1'); lo.wait_for_function("__m.some(m=>m.c==='upCommit')"); print('chưa đăng nhập vẫn được báo và cập nhật: đạt')
    state['bad']=True; pg.evaluate("updateSheet(true)"); pg.wait_for_selector('[data-go]:not([hidden])'); pg.screenshot(path='/tmp/shots/30-cap-nhat.png'); pg.click('[data-go]'); pg.wait_for_function("document.querySelector('[data-m]').textContent.includes('đang được phát hành')"); assert not pg.evaluate("__m.some(m=>m.c.startsWith('up'))"); print('tệp sai mã kiểm bị từ chối: đạt')
    state['bad']=False; pg.click('[data-go]'); pg.wait_for_function("__m.some(m=>m.c==='upCommit')"); m=pg.evaluate("__m.filter(m=>m.c.startsWith('up'))"); names={x['name'] for x in m if x['c']=='upFile'}; want=set(json.load(open(T+'/www/update.json'))['files']); assert names==want and m[0]['c']=='upBegin' and m[-1]['v']==json.load(open(T+'/www/update.json'))['v']; assert pg.evaluate("__m.some(m=>m.c==='booted')"); print('native nhận đủ',len(names),'tệp: đạt'); b.close()
