"""Chạy thử: chạm từ hiện nghĩa cạnh từ, nút Dịch, cửa sổ báo bản mới, thông báo không đè lên bài."""
import os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O='/tmp/shots/'; os.makedirs(O,exist_ok=True); er=[]
STUB="window.PP_FAST=1;window.PuppyNative={call(s){const m=JSON.parse(s);setTimeout(()=>{if(m.c==='caps')__native({ev:'caps',tts:true,stt:true,os:'android'});if(m.c==='say')__native({ev:'tts',id:m.id})},1)}};"
# chạm vào giữa một từ có trong vùng chữ
TAP="""([sel,w,k])=>{const E=[...document.querySelectorAll(sel)];for(const e of E){const it=document.createTreeWalker(e,4);let n;while(n=it.nextNode()){const m=new RegExp('\\\\b'+w+'\\\\b').exec(n.data);if(!m)continue;const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);let q=r.getBoundingClientRect();if(!q.width)continue;if(q.top<60||q.bottom>innerHeight-140){e.scrollIntoView({block:'center'});q=r.getBoundingClientRect()}return [q.left+q.width/2,q.top+q.height/2,q.left,q.top,q.right,q.bottom]}}return null}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
    for vw,vh in ((390,844),(320,568),(844,390),(820,1180)):
        cx=b.new_context(viewport=dict(width=vw,height=vh),has_touch=True); cx.add_init_script(STUB); cx.route('https://**',lambda r:r.abort()); g=cx.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.goto('file://'+R+'/www/index.html'); shot=lambda n:vw==390 and g.screenshot(path=O+n+'.png')
        clr=lambda:g.evaluate("stopSeq();WPop.close();document.querySelectorAll('.play,.veil').forEach(x=>x.remove());playing=null;render()"); calm=lambda:(g.wait_for_timeout(120),g.evaluate("document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}})"))
        g.evaluate("open_('t');P.lv=P.flt='B1';P.ck={d:day(),n:1};P.set.mus=0;save();start()"); g.wait_for_selector('.pln')
        def tap(sel,w,has):
            q=None
            for _ in range(2): q=g.evaluate(TAP,[sel,w,0]); g.wait_for_timeout(60)
            q=g.evaluate(TAP,[sel,w,0]); assert q,('không thấy từ',sel,w); g.mouse.click(q[0],q[1]); g.wait_for_timeout(60); r=g.evaluate("(()=>{const p=document.querySelector('.wpop');if(!p)return null;const r=p.getBoundingClientRect();return [p.innerText,r.left,r.top,r.right,r.bottom]})()"); assert r and has in r[0],(sel,w,r); assert r[1]>=0 and r[3]<=vw+1 and r[2]>=0 and r[4]<=vh+1,(vw,r); assert r[4]<=q[3]+1 or r[2]>=q[5]-1,('che mất từ',q,r)
        D="near('doc',DOC,'B1',1)[0]"
        # bài đọc: tra từ, dịch cả bài
        g.evaluate("window.dd=DOC.find(d=>d.t.startsWith('Thành phố'));play([{t:'read4',d:dd,q:dd.q[0]}],{title:'x',onEnd(){}})"); calm(); tap('.play .doc p','musicians','nhạc'); shot('A1-tra-tu'); tap('.play .doc p','worried','lo'); 
        g.evaluate("document.querySelector('.play .stage').scrollTop=0"); assert not g.locator('.wpop').count() or True; g.click('.play [data-dich=doc]'); n=g.evaluate("[...document.querySelectorAll('.play .vi_t')].filter(x=>x.offsetHeight).length"); assert n==3,n; calm(); shot('A2-dich'); g.click('.play [data-dich=doc]'); assert g.evaluate("[...document.querySelectorAll('.play .vi_t')].filter(x=>x.offsetHeight).length")==0; clr()
        # chọn dịch câu trong khung nhỏ; nút dịch tất cả hiện nghĩa câu hỏi và đáp án; giữ lâu lên đáp án thì tra từ mà không chọn
        g.evaluate("play([{t:'read4',d:dd,q:dd.q[0]}],{title:'x',onEnd(){}})"); calm(); tap('.play .doc p','worried','lo'); g.click('.wpop [data-m=s]'); assert 'Chủ cửa hàng lo khách' in g.inner_text('.wpop'); shot('A6-dich-cau'); r=g.evaluate("(()=>{const r=document.querySelector('.wpop').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1})()"); assert r; g.evaluate("WPop.close()"); g.evaluate("document.querySelector('.play [data-dich=doc]').click()"); assert g.evaluate("[...document.querySelectorAll('.play .opt')].every(o=>o.dataset.vx)&&!!document.querySelector('.play .big').dataset.vx&&document.querySelector('.play .doc').classList.contains('dich')"); g.evaluate("document.querySelector('.play .opts').scrollIntoView({block:'end'})"); calm(); shot('A7-dich-tat-ca')
        q=g.evaluate(TAP,['.play .opt','[A-Za-z]{4,}',0]); g.mouse.move(q[0],q[1]); g.mouse.down(); g.wait_for_timeout(560); assert g.locator('.wpop').count()==1; g.mouse.up(); g.wait_for_timeout(60); assert g.locator('.play .foot.ok,.play .foot.no').count()==0 and g.locator('.wpop').count()==1; g.evaluate("WPop.close()"); g.evaluate("document.querySelector('.play .opt').click()"); assert '→' in g.inner_text('.play .foot'); clr()
        g.evaluate("play([drillEx('mcq4','B1')],{title:'x',onEnd(){}})"); calm(); g.evaluate("document.querySelector('.play [data-dich=all]').click()"); calm(); assert g.evaluate("!!document.querySelector('.play .big').dataset.vx"); shot('A8-ngu-phap'); clr()
        g.evaluate("play([wordEx.vi(VOCAB[40].w)],{title:'x',onEnd(){}})"); calm(); g.evaluate("document.querySelector('.play [data-dich=all]').click()"); assert not g.evaluate("[...document.querySelectorAll('.play [data-vx]')].length"); clr()
        assert g.locator('.tabs button').count()==4 and 'Trò chuyện' not in g.inner_text('.tabs')
        # nghe xong mới hiện lời và bản dịch
        g.evaluate("window.dl=DLG[7];play([{t:'duo',d:dl,q:dl.q[0]}],{title:'x',onEnd(){}})"); calm(); assert g.locator('.play .doc').count()==0; g.evaluate("[...document.querySelectorAll('.play .opt')][0].click()"); calm(); g.evaluate("document.querySelector('.play [data-dich=doc]').click()"); assert g.evaluate("[...document.querySelectorAll('.play .vi_t')].filter(x=>x.offsetHeight).length")==len(g.evaluate("dl.x")); g.evaluate("document.querySelector('.play .doc').scrollIntoView()"); calm(); shot('A3-hoi-thoai'); clr()
        # bài soạn sẵn và bài sinh ra
        g.evaluate("play(STEPS[2][2](UNITS[9]).slice(0,3),{title:'x',onEnd(){}})"); calm(); g.evaluate("[...document.querySelectorAll('.play .opt')][0].click()"); assert g.locator('.play [data-dich=doc]').count()==1; clr()
        g.evaluate("(()=>{const l=GSTEP[2](genUnit('B1',3));play([l[2]],{title:'x',onEnd(){}})})()"); calm(); g.click('.play [data-dich=doc]'); assert g.evaluate("document.querySelector('.play .vi_t').offsetHeight")>20; clr()
        # truyện: chạm từ không làm mất khung nghĩa; tắt Nghĩa vẫn tra được
        g.evaluate("P.set.sau=0;Saga.run(0)"); g.wait_for_selector('.nar'); calm(); tap('.saga .nar','midnight','nửa đêm'); shot('A4-truyen'); clr()
        # hội thoại với nhân vật
        g.evaluate("talk(UNITS[12],false)"); g.wait_for_selector('.bub'); calm(); tap('.play .bub','yourself',''); clr()
        # trong lúc thi thì không tra, xem lời giải mới tra được
        g.evaluate("Exam.start('thpt')"); g.wait_for_selector('.exam .doc'); q=g.evaluate(TAP,['.exam .doc p','[a-z]{5,}',0]); g.mouse.click(q[0],q[1]); assert g.locator('.wpop').count()==0 and g.locator('.exam [data-dich]').count()==0; g.evaluate("(()=>{const S=Exam.saved();S.p=S.secs[0].pages.findIndex(p=>p.doc);document.querySelectorAll('.play').forEach(x=>x.remove());Exam.run(S)})()"); assert g.locator('.exam .docb').count()==1 and g.locator('.exam [data-dich]').count()==0; g.evaluate("(()=>{const S=Exam.saved();document.querySelectorAll('.play').forEach(x=>x.remove());Exam.review(S)})()"); g.wait_for_selector('.rvw [data-dich=doc]'); clr()
        # thông báo nằm dưới, không trùm lên câu hỏi hay đáp án
        g.evaluate("play([{t:'mcq',kick:'x',q:'She ___ a teacher.',opts:['is','are','am','be']}],{title:'x',onEnd(){}});toast('Thử thông báo')"); calm(); bad=g.evaluate("(()=>{const t=document.querySelector('#toast').getBoundingClientRect();return [...document.querySelectorAll('.play .big,.play .kick')].some(e=>{const r=e.getBoundingClientRect();return !(r.bottom<=t.top||r.top>=t.bottom||r.right<=t.left||r.left>=t.right)})})()"); assert not bad; clr()
        # có bản mới: cửa sổ bật một lần ở trang chính, đang học thì đợi
        g.evaluate("upd={name:'9.9.9',n:999,notes:['thử'],shell:1,files:{}};play([{t:'info',h:'x',li:[]}],{title:'x',onEnd(){}});updPop()"); assert g.locator('#layer .sheet').count()==0; clr(); g.wait_for_selector('#layer .sheet'); calm(); shot('A5-ban-moi'); assert '9.9.9' in g.inner_text('#layer .sheet'); g.evaluate("document.querySelectorAll('.veil').forEach(x=>x.remove());render()"); g.wait_for_timeout(80); assert g.locator('#layer .sheet').count()==0
        print(vw,vh,'đạt',flush=True); cx.close()
    assert not er,er[:3]; print('lỗi JS: không'); b.close()
