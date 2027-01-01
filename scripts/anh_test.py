"""Câu hỏi có ảnh: ảnh nào cũng hiện, đủ nét, không đẩy đáp án ra ngoài màn hình; bài thi và nguồn ảnh."""
import os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O='/tmp/shots/'; er=[]; bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(); g.set_default_timeout(8000); g.route('https://**',lambda r:r.abort()); g.on('pageerror',lambda e:er.append(str(e))); g.goto('file://'+R+'/www/index.html')
    g.evaluate("open_('t');P.lv=P.flt='A2';P.ck={d:day(),n:1};P.set.mus=0;save();start()"); g.wait_for_timeout(300); n=g.evaluate('PIC.length')
    for w,h in [(390,844),(320,568),(844,390),(820,1180)]:
        g.set_viewport_size(dict(width=w,height=h))
        for i in range(n):
            g.evaluate(f"document.querySelectorAll('.play').forEach(x=>x.remove());playing=null;play([{{t:'ears',pic:PIC[{i}][0],opts:PIC[{i}][1],vi:PIC[{i}][2]}}],{{title:'x',onEnd(){{}}}})"); g.wait_for_timeout(380); g.evaluate("document.querySelector('.pic_ img').decode()")
            r=g.evaluate("""()=>{const m=document.querySelector('.play .pic_ img'),q=m.getBoundingClientRect(),o=[...document.querySelectorAll('.play .opt')].pop().getBoundingClientRect(),f=document.querySelector('.play .stage').getBoundingClientRect();return [m.naturalWidth,Math.round(q.width),Math.round(q.height),Math.round(o.bottom-f.bottom),q.right>innerWidth+1]}""")
            if r[0]<400 or r[2]<110 or r[4] or r[3]>0: bad.append((w,i,r))
            if i in (0,8): g.wait_for_timeout(350); g.screenshot(path=f'{O}A_{w}_{i}.png')
    g.set_viewport_size(dict(width=390,height=844))
    g.evaluate("document.querySelectorAll('.opt')[0].click()"); g.wait_for_timeout(1500); g.screenshot(path=O+'A_giai.png')
    g.evaluate("void playing.leave;document.querySelectorAll('.play').forEach(x=>x.remove());playing=null;Exam.start?0:0")
    g.evaluate("(()=>{const b=document.createElement('div');b.id='zz';b.style='padding:16px';document.body.prepend(b);const pg=PG.pics(1)[0];Exam.body(b,pg)})()"); g.wait_for_timeout(200); assert g.locator('#zz img').evaluate('e=>e.complete&&e.naturalWidth>400'); g.evaluate("zz.remove()")
    g.evaluate("setOpen='Display & Updates';settings()"); g.wait_for_timeout(300); g.click('[data-a=anh]'); g.wait_for_timeout(500); assert g.locator('.ngu_ p').count()==n; g.screenshot(path=O+'A_nguon.png')
    b.close(); print('tràn:',bad[:12],len(bad)); assert not er,er; assert not bad; print('ảnh câu hỏi: đạt')
