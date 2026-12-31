"""Kiểm đồng bộ với máy chủ giả lập: đăng ký, hai máy, xung đột khi mất mạng, gom lượt gửi, admin, đổi và quên mật khẩu."""
import http.server, json, os, threading, functools, re
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R+'/www')); threading.Thread(target=srv.serve_forever,daemon=True).start(); URL=f'http://localhost:{srv.server_port}/index.html'
A={}; S={}; log=[]; pages=[]
def ses(u): return dict(id='id-'+A[u]['id'],a='tok-'+A[u]['id'],r='ref',x=4e9,u=u,role='admin' if u=='admin' else 'user')
def server(rt):
    q=rt.request; h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}; ok=lambda o,c=200: rt.fulfill(status=c,body=json.dumps(o),headers=h)
    if q.method=='OPTIONS': return rt.fulfill(status=204,headers=h)
    path=q.url.split('.co')[1]; b=json.loads(q.post_data or '{}'); log.append(path.split('?')[0]+(':'+b['do'] if 'do' in b else ''))
    if 'functions' in path:
        u,d=b['u'],b['do']
        if d=='signup':
            if u in A: return ok({'e':'taken'},400)
            A[u]=dict(p=b['p'],id=u,c='12345678'); return ok({**ses(u),'code':'12345678'})
        if d=='reset':
            if u not in A or A[u]['c']!=b['c']: return ok({'e':'code'},400)
            A[u]['p']=b['p']; return ok(ses(u))
        if u not in A or A[u]['p']!=b['p']: return ok({'e':'pass'},400)
        if d=='password': A[u]['p']=b['n']
        if d=='rename':
            if b['n'] in A: return ok({'e':'taken'},400)
            A[b['n']]=A.pop(u); u=b['n']
        if d=='delete': S.pop(A.pop(u)['id'],None); return ok({'ok':True})
        return ok(ses(u))
    me=q.headers['authorization'].split('tok-')[1]; cur=S.get(me)
    if 'marks' in path: return ok([{'rev':cur['rev']}] if cur else [])
    if 'saves' in path: return ok([cur] if cur else [])
    if 'push_save' in path:
        if (cur['rev'] if cur else 0)!=b['p_base'] and cur: return ok({'ok':False,**cur})
        S[me]=dict(rev=(cur['rev'] if cur else 0)+1,data=b['p_data']); return ok({'ok':True,'rev':S[me]['rev']})
WS="""window.PP_FAST=1;window.__ws=[];window.WebSocket=class{constructor(u){this.readyState=1;this.sent=[];__ws.push(this);setTimeout(()=>this.onopen(),5)}send(m){this.sent.push(JSON.parse(m))}close(){this.readyState=3;this.onclose&&this.onclose()}};"""
def shot(pg,n): pg.screenshot(path=f'/tmp/shots/{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None); er=[]
    def dev():
        c=b.new_context(viewport=dict(width=390,height=844)); c.add_init_script(WS); c.route('https://*.supabase.co/**',server); g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.goto(URL); return c,g
    def up(g,u,pw): 
        if g.locator('[data-go=up]').count(): g.click('[data-go=up]')
        g.fill('[name=u]',u); g.fill('[name=p]',pw); g.click('form .btn'); assert g.inner_text('.code')=='12345678'; g.click('.sheet .btn'); g.click('[data-l=A1]'); g.click('.wrap>.btn'); g.wait_for_selector('.tabs')
    def login(g,u,pw):
        if g.locator('[data-go=in]').count(): g.click('[data-go=in]')
        g.fill('[name=u]',u); g.fill('[name=p]',pw); g.click('form .btn')
    fast="Net.idle=60;Net.gap=0;void 0"
    c1,m1=dev(); up(m1,'lan','matkhau1'); n=len(log)
    m1.evaluate("for(let i=0;i<30;i++)gain(5,1);void 0"); m1.wait_for_timeout(900); assert len(log)==n,('gửi quá sớm',log[n:])
    m1.evaluate(fast+";for(let i=0;i<20;i++)Net.soon()"); m1.wait_for_timeout(700); assert log[n:].count('/rest/v1/rpc/push_save')==1 and S['lan']['data']['xp']==150,log[n:]
    k=len(log); m1.evaluate("for(let i=0;i<9;i++)Net.soon()"); m1.wait_for_timeout(600); assert len(log)==k,'không đổi thì không gửi'; assert 'matkhau1' not in json.dumps(S); print('tự lưu, gom lượt gửi, không gửi khi không đổi: đạt')
    c2,m2=dev(); login(m2,'lan','matkhau1'); m2.wait_for_selector('.v-home'); assert m2.evaluate('P.xp')==150; print('đăng nhập máy thứ hai lấy được tiến độ: đạt')
    m2.wait_for_function("__ws.length&&__ws[0].sent.length"); j=m2.evaluate("__ws[0].sent[0]"); assert j['event']=='phx_join' and j['payload']['config']['postgres_changes'][0]['filter']=='user_id=eq.id-lan'
    m1.evaluate("gain(50,0);P.done['a1-1']=[3,0,0,0,0];save();void 0"); m1.wait_for_function("Net.cfg.rev===2"); m2.evaluate("__ws.at(-1).onmessage({data:JSON.stringify({event:'postgres_changes',payload:{data:{record:{rev:2,dev:'khac'}}}})})"); m2.wait_for_function("P.xp===200&&P.done['a1-1'][0]===3"); print('máy kia học, máy này cập nhật ngay: đạt')
    m2.evaluate(fast); c1.set_offline(True); c2.set_offline(True); m1.evaluate("gain(10,2);P.done['a1-1']=[3,2,0,0,0];save();void 0"); m2.evaluate("gain(20,1);P.done['a1-1']=[3,0,3,0,0];P.pet.dogs.corgi=newDog('Bo');save();void 0"); c1.set_offline(False); m1.wait_for_function("Net.cfg.rev===3",timeout=9000); c2.set_offline(False); m2.wait_for_function("Net.cfg.rev===4",timeout=9000)
    r=m2.evaluate("[P.xp,P.done['a1-1'].join(),!!P.pet.dogs.corgi]"); assert r==[230,'3,2,3,0,0',True],r; m1.evaluate("Net.pull()"); m1.wait_for_function("P.xp===230&&!!P.pet.dogs.corgi"); print('cùng học khi mất mạng rồi trộn lại, không mất gì: đạt')
    # tài khoản cũ chỉ có trên máy
    c3,m3=dev(); c3.set_offline(True); up_=m3.evaluate("Auth.register('cuu','matkhau9').then(r=>{open_(r.u);P.lv=P.flt='A1';P.xp=77;save();return r.code})"); c3.set_offline(False); m3.reload(); m3.wait_for_selector('[data-lk]'); shot(m3,'70-bat-tu-luu'); m3.click('[data-lk]'); m3.fill('.sheet [name=p]','saiiii'); m3.click('.sheet .btn'); m3.wait_for_function("document.querySelector('.sheet .err').textContent.includes('chưa đúng')"); m3.fill('.sheet [name=p]','matkhau9'); m3.click('.sheet form .btn'); m3.wait_for_selector('.code'); m3.click('.sheet .btn'); m3.evaluate(fast+";Net.soon()"); m3.wait_for_function("Net.cfg&&Net.cfg.rev>=1"); assert S['cuu']['data']['xp']==77; print('bật tự lưu cho tài khoản cũ: đạt')
    # đổi mật khẩu, quên mật khẩu, đổi tên, xóa
    m3.evaluate("Acct.pass('matkhau9','matkhau10')"); assert A['cuu']['p']=='matkhau10' and m3.evaluate("Auth.login('cuu','matkhau10')")=='cuu'; assert m3.evaluate("Acct.re('cuu','00000000','abcdefg').catch(e=>e)")=='Mã khôi phục chưa đúng.'; assert m3.evaluate("Acct.re('cuu','12345678','matkhau11')")=='cuu'; assert m3.evaluate("Acct.name('lan','matkhau11').catch(e=>e)").startswith('Tên này đã có người'); m3.evaluate("Acct.name('cuu.moi','matkhau11')"); assert m3.evaluate("[U,!!Net.cfg,P.xp]")==['cuu.moi',True,77]; m3.evaluate("Acct.del('matkhau11')"); assert 'cuu.moi' not in A and 'cuu' not in S; print('đổi, quên mật khẩu, đổi tên, xóa: đạt')
    # admin
    c4,m4=dev(); up(m4,'admin','thu-nghiem-123'); r=m4.evaluate("[isAdmin(),wallet(),Object.keys(P.pet.dogs).length===Object.keys(BREED).length,P.pet.area.length,slots(),(()=>{const R=road(trOf(),6);return R.next.every(u=>unitOpen(u,R)&&stepOpen(u,4,R))})(),P.pet.own.length===Object.keys(DECO).length,lvOf('sao')]"); assert r==[True,999999,True,4,5,True,True,20],r; m4.evaluate("render()"); assert m4.locator('.unit.lk').count()==0; m4.evaluate("settings()"); m4.wait_for_timeout(200); m4.evaluate("[...document.querySelectorAll('.setv h2')].find(h=>h.textContent==='Tài khoản').scrollIntoView()"); shot(m4,'71-admin'); assert not m1.evaluate("isAdmin()"); print('admin mở hết: đạt')
    # đăng xuất rồi vào lại
    m4.click('.setv [data-a=out]'); assert m4.evaluate("KV.get('sb.admin').r")==''; login(m4,'admin','thu-nghiem-123'); m4.wait_for_selector('.v-home'); assert m4.evaluate('isAdmin()&&!Net.cfg.out'); assert not er,er; print('đăng xuất, vào lại: đạt')
    c5=b.new_context(viewport=dict(width=390,height=844)); c5.add_init_script(WS+"Object.defineProperty(navigator,'onLine',{get:()=>false});window.PuppyNative={call(s){const m=JSON.parse(s);if(m.c==='caps')setTimeout(()=>__native({ev:'caps',tts:false,stt:false,os:'android',shell:3}),1)}};"); c5.route('https://*.supabase.co/**',server); c5.route('https://raw.githubusercontent.com/**',lambda r:r.fulfill(body='{}',headers={'access-control-allow-origin':'*'})); g=c5.new_page(); g.goto(URL); A.pop('admin'); S.pop('admin',None); up(g,'admin','thu-nghiem-123'); assert g.evaluate('isAdmin()'); assert g.evaluate("whyNet()").startswith('App đang cài là bản cũ'); print('Android báo sai trạng thái mạng vẫn đăng ký được: đạt'); b.close()
