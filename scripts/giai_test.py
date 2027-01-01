"""Lời giải sau mỗi câu, giọng đọc chờ câu hiện ra, thông báo giữa màn hình, màn chính mới và gợi ý."""
import os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O='/tmp/shots/'; er=[]
STUB="window.__say=[];window.PuppyNative={call(s){const m=JSON.parse(s);setTimeout(()=>{if(m.c==='caps')__native({ev:'caps',tts:true,stt:true,os:'android',shell:4});if(m.c==='say'){__native({ev:'tts',id:m.id})}},m.c==='say'?300:1);if(m.c==='say')window.__say.push([m.text,performance.now()])}};"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None); cx=b.new_context(viewport=dict(width=390,height=844)); cx.add_init_script(STUB); cx.route('https://**',lambda r:r.abort()); g=cx.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.goto('file://'+R+'/www/index.html'); shot=lambda n:g.screenshot(path=O+n+'.png')
    g.evaluate("open_('t');P.lv=P.flt='A2';P.ck={d:day(),n:1};P.set.mus=0;save();start()"); g.wait_for_selector('.tdy'); g.wait_for_timeout(500); shot('D1-home')
    Q={'vocab':"wordEx.vi(VOCAB.find(v=>v.w[0]==='borrow')?.w||VOCAB[40].w)",'nghe-tu':"wordEx.hear(VOCAB[50].w)",'grammar':"sx.gap(sent('hab','gt'))",'doc':"{t:'read4',d:DOC[18],q:DOC[18].q[2]}",'tfng':"{t:'tfng',d:DOC[22],f:DOC[22].f[1]}",'duo':"{t:'duo',d:DLG[4],q:DLG[4].q[0]}",'ears':"{t:'ears',say:ASK[20][1],opts:ASK[20][2],vi:ASK[20][3]}",'mcq4':"{t:'mcq',kick:'Chọn từ đúng',q:esc(MCQ[3][1]),opts:MCQ[3][2].map(esc),note:esc(MCQ[3][3])}",'err':"{t:'err',x:ERR[4]}",'stress':"{t:'stress',w:VOCAB.find(v=>v.w[0]==='customer').w}",'dap':"replyEx('A2',false)"}
    for k,q in Q.items():
        for w in (1,0):
            g.evaluate(f"play([{q}],{{title:'x',onEnd(){{}},retry:false}})"); g.wait_for_timeout(120); g.evaluate("""w=>{const ex=null,B=[...document.querySelectorAll('.play .stage .opt,.play .stage .errb')];const a=B.map(x=>x.textContent);window.__B=B;B[w?B.length-1:0].click()}""",w); g.wait_for_selector('.xpl'); g.wait_for_timeout(520)
            r=g.evaluate("""()=>{const x=document.querySelector('.xpl'),s=document.querySelector('.play .stage').getBoundingClientRect(),r=x.getBoundingClientRect();return [!!x.querySelector('.wy_,.ev_,.vw_'),!!x.querySelector('.dv_ p'),Math.round(r.top-s.top),Math.round(s.bottom-r.top),x.innerText,document.documentElement.scrollWidth<=innerWidth]}"""); assert r[0] and r[1] and r[2]>=-2 and r[3]>120 and r[5],(k,r)
            if w: shot('D2-'+k)
            g.evaluate("document.querySelectorAll('.play').forEach(x=>x.remove());playing=null;if(Voice.cur)Voice.cur.drop();Voice.stop()")
    print('lời giải và bản dịch ở mọi dạng: đạt',flush=True)
    # giọng đọc chờ sau khi câu hiện ra, chuyển câu sớm thì không đọc câu cũ
    for q in ("wordEx.vi(VOCAB[40].w)","wordEx.hear(VOCAB[50].w)","{t:'card',w:VOCAB[30].w}","{t:'duo',d:DLG[4],q:DLG[4].q[0]}"):
        t=g.evaluate(f"(()=>{{__say.length=0;const t=performance.now();play([{q}],{{title:'x',onEnd(){{}}}});return t}})()"); g.wait_for_function('__say.length>0',timeout=4000); d=g.evaluate('__say[0][1]')-t; assert 700<d<1400,(q,d)
        g.evaluate("document.querySelectorAll('.play').forEach(x=>x.remove());playing=null;stopSeq()"); g.wait_for_timeout(200)
    g.evaluate("__say.length=0;play([wordEx.vi(VOCAB[40].w)],{title:'x',onEnd(){}})"); g.wait_for_timeout(200); g.evaluate("void playing.leave()"); g.evaluate("document.querySelector('.sheet [data-y]').click()"); g.wait_for_timeout(1100); assert g.evaluate('__say.length')==0
    g.evaluate("__say.length=0;Voice.say('now')"); assert g.evaluate('__say.length')==1; print('giọng đọc chờ câu hiện ra: đạt',flush=True)
    # thông báo nằm giữa màn hình, chạm là tắt
    g.evaluate("toast('Hãy xong chặng Vocab trước nhé.')"); g.wait_for_timeout(350); r=g.evaluate("(()=>{const r=document.querySelector('#toast').getBoundingClientRect();return [(r.top+r.bottom)/2/innerHeight,(r.left+r.right)/2/innerWidth]})()"); assert abs(r[0]-.5)<.02 and abs(r[1]-.5)<.02,r; shot('D3-thong-bao'); g.mouse.click(195,120); g.wait_for_timeout(260); assert g.evaluate("getComputedStyle(document.querySelector('#toast')).visibility")=='hidden'; g.evaluate("document.querySelectorAll('.veil').forEach(x=>x.remove());tab='home';render()"); print('thông báo giữa màn hình: đạt',flush=True)
    # bấm nút chính thì chạy việc đầu tiên chưa xong
    g.evaluate("window.__r=[];const o=Plan.run;Plan.run=x=>{__r.push(x[0]);};1"); g.click('[data-next]'); assert g.evaluate("__r[0]===Plan.get().it.find(x=>!x[2])[0]")
    g.evaluate("P.hist[day()-1]=70;P.hist[day()-2]=30;P.hist[day()-4]=60;Plan.get().it[0][2]=1;P.st=3;render()"); g.wait_for_timeout(200); shot('D4-dang-hoc'); assert 'Còn' in g.inner_text('.tdh')
    g.evaluate("Plan.get().it.forEach(x=>x[2]=1);render()"); g.wait_for_timeout(200); shot('D5-xong'); assert 'Goal reached' in g.inner_text('.tdh')
    # đứng yên lâu thì gợi ý, không lặp lại ngay
    g.evaluate("P.pl=null;P.srs=Object.fromEntries(VOCAB.slice(0,9).map(v=>[v.k,[1,day()-1]]));P.dk={cloze:.4};Hint.IDLE=1500;Hint.at=Date.now();render()"); g.wait_for_selector('.hop',timeout=6000); assert g.locator('.hop').count()==3; g.wait_for_timeout(300); shot('D6-goi-y'); g.click('.veil [data-c]'); g.wait_for_timeout(4500); assert g.locator('.hop').count()==0
    g.click('[data-hint]'); g.wait_for_selector('.hop'); g.click('.veil [data-c]')
    # quay lại sau vài ngày
    g.evaluate("P.hist={};P.hist[day()-4]=50;P.done={'a1-1':[3,3,0,0,0]};Hint.IDLE=1e9;start()"); g.wait_for_selector('.hop',timeout=4000); assert 'nghỉ 4 ngày' in g.inner_text('.veil'); shot('D7-tro-lai'); g.evaluate("document.querySelectorAll('.veil').forEach(x=>x.remove())"); print('màn chính, gợi ý khi đứng yên và khi trở lại: đạt',flush=True)
    for w,h in ((320,568),(844,390),(820,1180)):
        g.set_viewport_size(dict(width=w,height=h)); g.evaluate("render();scrollTo(0,0)"); g.wait_for_timeout(250); shot(f'D8-{w}'); assert g.evaluate("document.documentElement.scrollWidth<=innerWidth"); g.evaluate("play([{t:'read4',d:DOC[18],q:DOC[18].q[2]}],{title:'x',onEnd(){}})"); g.wait_for_timeout(100); g.evaluate("[...document.querySelectorAll('.play .opt')].pop().click()"); g.wait_for_timeout(600); shot(f'D9-{w}'); g.evaluate("document.querySelectorAll('.play').forEach(x=>x.remove());playing=null;stopSeq()")
    assert not er,er[:3]; print('lỗi JS: không'); b.close()
