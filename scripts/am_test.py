"""Chạy thử bản web qua http: có nhạc, có hiệu ứng, bộ âm bị ngắt thì tự tỉnh lại. Hội thoại: luôn hiện câu trả lời dù giọng lỗi, mọi lời đáp có bản dịch câu."""
import http.server,functools,threading,os,json
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R+'/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
PEAK="""async()=>{const a=Snd.c.createAnalyser();a.fftSize=2048;Snd.mg.connect(a);Snd.sg.connect(a);let m=0;const d=new Float32Array(2048);for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,40));a.getFloatTimeDomainData(d);for(const x of d)m=Math.max(m,Math.abs(x))}return m}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
    cx=b.new_context(viewport=dict(width=390,height=844)); cx.route(lambda u:'127.0.0.1' not in u,lambda r:r.abort()); g=cx.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.goto(f'http://127.0.0.1:{srv.server_port}/index.html')
    g.evaluate("open_('t');P.lv=P.flt='A2';P.ck={d:day(),n:1};save();start()"); g.wait_for_selector('.tabs'); g.mouse.click(200,400); g.evaluate("document.querySelectorAll('.play,.veil').forEach(x=>x.remove());playing=null;render()"); g.mouse.click(5,300); g.wait_for_function("Music.src",timeout=15000); g.wait_for_timeout(900)
    m=g.evaluate(PEAK); print('biên độ nhạc',round(m,3)); assert m>.01
    g.evaluate("P.set.mus=0;mood()"); g.wait_for_timeout(1200); g.evaluate("setTimeout(()=>sfx('win'),200)"); m=g.evaluate(PEAK); print('biên độ hiệu ứng',round(m,3)); assert m>.02; g.evaluate("P.set.mus=.35;mood()"); g.wait_for_function("Music.src",timeout=15000)
    # giả lập Safari: bộ âm bị ngắt, resume không được; chạm hai lần thì dựng bộ âm mới và có nhạc lại
    g.evaluate("(()=>{const c=Snd.c;window.__old=c;c.suspend();Object.defineProperty(c,'state',{get:()=>c.__x?'closed':'interrupted'});c.resume=()=>Promise.reject();Snd.chk=0})()"); g.wait_for_timeout(200); g.mouse.click(5,300); g.wait_for_timeout(800); g.evaluate("Snd.chk=0"); g.mouse.click(5,300); g.wait_for_function("Snd.c&&Snd.c!==__old&&Snd.c.state==='running'&&Music.src",timeout=15000); g.wait_for_timeout(900); assert g.evaluate(PEAK)>.01
    # im lặng sau khi dùng micro trên iPhone chỉ kéo dài trong bài đó
    g.evaluate("Snd.quiet=true;render()"); assert not g.evaluate("Snd.quiet"); assert not er,er[:3]; print('âm thanh web: đạt',flush=True); cx.close()
    for nm,vs in dict(du=[dict(id='en-us-x-iob-local',name='Giọng Mỹ 1'),dict(id='en-us-x-tpd-local',name='Giọng Mỹ 2')],thieu_ten=[dict(id='a'),dict()],khong=[]).items():
        for boom in ('','throw new Error("hỏng");'):
            S="window.PuppyNative={call(s){const m=JSON.parse(s);if(m.c==='say'){%s}setTimeout(()=>{if(m.c==='caps')__native({ev:'caps',tts:true,stt:true,os:'android',shell:4,voices:%s})},1)}};"%(boom,json.dumps(vs))
            cx=b.new_context(viewport=dict(width=390,height=760)); cx.add_init_script(S); cx.route('https://**',lambda r:r.abort()); g=cx.new_page(); g.goto('file://'+R+'/www/index.html'); g.evaluate("open_('t');P.lv=P.flt='A2';P.ck={d:day(),n:1};save();start()"); g.wait_for_timeout(60)
            r=g.evaluate("""()=>{const o=new Set();for(const tr of ['A1','A2','B1','B2','it','ht','lg','kt','bh'])for(let i=0;i<20;i++){P.tr=LV.includes(tr)?'gt':tr;if(LV.includes(tr))P.flt=tr;const d=chat(tr);talk({d,once:1},false);document.querySelector('.play .foot .btn')?.click();const n=document.querySelectorAll('.play .foot .opt').length;if(n<2)o.add(tr+' '+n+' lựa chọn');document.querySelectorAll('.play').forEach(x=>x.remove());playing=null;for(const t of d.t){if(!t[4]||!t[4].length)o.add('thiếu dịch '+t[0]);[t[2][0],...t[3].map(z=>z[0]),...t[2].slice(1)].forEach((z,k)=>{const v=t[4][k]||t[4][0];if(/undefined|\\$\\{|NaN/.test(v))o.add(v)})}}return [...o].slice(0,6)}"""); assert not r,(nm,boom,r)
            # giọng đọc không báo xong (máy thật hay gặp): bấm Tiếp hoặc đợi, câu sau vẫn hiện đáp án
            g.evaluate("talk(UNITS[12],false);document.querySelector('.play .foot .btn')?.click()")
            for i in range(4):
                g.wait_for_function(f"[...document.querySelectorAll('.play .foot .opt')].some(o=>o.textContent===UNITS[12].d.t[{i}][2][0])",timeout=5000); g.evaluate(f"[...document.querySelectorAll('.play .foot .opt')].find(o=>o.textContent===UNITS[12].d.t[{i}][2][0]).click()"); g.wait_for_function("[...document.querySelectorAll('.play .foot .btn')].some(b=>b.textContent==='Tiếp')||document.querySelector('.endv')",timeout=5000); g.evaluate("[...document.querySelectorAll('.play .foot .btn')].filter(b=>b.textContent==='Tiếp').forEach(b=>b.click())")
            g.wait_for_selector('.endv',timeout=9000); cx.close()
    print('hội thoại luôn có câu trả lời, đủ bản dịch: đạt')
    # bài dài nằm trong khung cuộn, chỉ một nút dịch
    for w,h in ((390,844),(320,568),(844,390)):
        cx=b.new_context(viewport=dict(width=w,height=h)); cx.add_init_script("window.PP_FAST=1"); cx.route('https://**',lambda r:r.abort()); g=cx.new_page(); g.goto('file://'+R+'/www/index.html'); g.evaluate("open_('t');P.lv=P.flt='B2';P.ck={d:day(),n:1};save();start();window.dd=DOC.find(d=>d.t.startsWith('The Four'));play([{t:'read4',d:dd,q:dd.q[0]}],{title:'x',onEnd(){}})"); g.wait_for_timeout(500)
        r=g.evaluate("(()=>{const b=document.querySelector('.play .docb'),v=[...document.querySelectorAll('.play .trb')].filter(x=>x.offsetWidth).length;return [b.clientHeight,b.scrollHeight,innerHeight,v]})()"); assert r[0]<=r[2]*.53 and r[1]>r[0]*1.5 and r[3]==1,r
        g.evaluate("document.querySelector('.play [data-dich=doc]').click()"); assert g.evaluate("[...document.querySelectorAll('.play .opt')].every(o=>o.dataset.vx)"); w==390 and (g.wait_for_timeout(300),g.screenshot(path='/tmp/shots/B1-cuon.png'))
        if w==390:
            g.evaluate("document.querySelectorAll('.play').forEach(x=>x.remove());play([drillEx('ears2','B1')],{title:'x',onEnd(){}})"); g.wait_for_function("[...document.querySelectorAll('.play .opt')].every(o=>o.innerText.trim().length>2)",timeout=15000); g.wait_for_timeout(200); g.screenshot(path='/tmp/shots/B2-hoi-dap.png'); g.evaluate("document.querySelectorAll('.play').forEach(x=>x.remove());Exam.start('thpt')"); g.wait_for_timeout(200); g.evaluate("(()=>{const S=Exam.saved();S.p=S.secs[0].pages.length-1;document.querySelectorAll('.play').forEach(x=>x.remove());Exam.run(S)})()"); g.wait_for_timeout(400); g.screenshot(path='/tmp/shots/B3-thi.png')
        cx.close()
    print('bài dài cuộn gọn, một nút dịch: đạt'); b.close()
