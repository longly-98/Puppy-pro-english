"""Chạy thử mọi dạng bài mới và mọi đề thi: dựng đề nhiều lần, làm hết một đề, xem lời giải, làm tiếp đề dở, hết giờ, sức chứa màn hình nhỏ."""
import os,sys
from playwright.sync_api import sync_playwright
W=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'www','index.html'); O='/tmp/shots/'; er=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None); cx=b.new_context(viewport=dict(width=390,height=844)); cx.add_init_script("window.PP_FAST=1;window.PP_NOSTT=1"); cx.route('https://**',lambda r:r.abort()); g=cx.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.goto('file://'+W)
    g.fill('[name=u]','lan'); g.fill('[name=p]','123456'); g.click('form .btn'); g.click('.sheet .btn'); g.click('[data-l=B1]'); g.click('.wrap>.btn'); g.wait_for_selector('.tabs'); g.evaluate("P.ck={d:day(),n:1};save()"); shot=lambda n:g.screenshot(path=O+n+'.png')
    # mỗi dạng bài: đáp án đúng phải được chấm đúng, đáp án sai chấm sai
    SOLVE="""async([k,good])=>{const wait=(f,n=60)=>new Promise((r,j)=>{const t=setInterval(()=>{const v=f();if(v){clearInterval(t);r(v)}else if(--n<0){clearInterval(t);j('chờ quá lâu '+k)}},20)});
      let acc=null;const x=drillEx(k,'B1');play([x],{title:'x',retry:false,onEnd:a=>{acc=a}});const S=await wait(()=>document.querySelector('.play .stage>div'));const Q=s=>[...document.querySelectorAll('.play '+s)],by=t=>Q('.opt').find(o=>o.textContent.trim()===t);await wait(()=>Q('.opt,.errb,.gapb,textarea,input,.sq').length);
      if(x.t==='err'){const w=x.x[1].findIndex(p=>p[1]);Q('.errb')[good?w:(w?0:1)].click()}
      else if(x.t==='ears'){const o=Q('.opt'),i=o.findIndex(e=>e.querySelector('.et_').textContent.trim()===x.opts[0]);o[good?i:(i?0:1)].click()}
      else if(x.t==='cloze'){for(let i=0;i<x.d.g.length;i++){Q('.gapb')[i].click();by(x.d.g[i][good?0:1]).click()}Q('.foot .btn')[0].click()}
      else if(x.t==='xform'){Q('textarea')[0].value=good?x.x[3][0]:x.x[2]+' banana';Q('.foot .btn')[0].click()}
      else if(x.t==='hfill'){Q('input')[0].value=good?x.w[5]:'zzz';Q('.foot .btn')[0].click()}
      else if(x.t==='seq'){const n=x.x.length,o=[...Array(n-1).keys()].map(i=>i+1);if(!good)o.reverse();o.forEach(i=>document.querySelector(`.play .sq[data-i="${i}"]`).click());Q('.foot .btn')[0].click()}
      else if(x.t==='sort'){for(let z=0;z<9;z++){const w=document.querySelector('.play [data-w]');if(!w||document.querySelector('.foot.ok,.foot.no'))break;const G=x.g.find(q=>q[1].includes(w.textContent))[0];Q('.opt').find(o=>(o.dataset.g===G)===good).click();await new Promise(r=>setTimeout(r,25))}}
      else if(x.t==='essay'||x.t==='talkf'){const s=(x.w?x.w[2]:x.x[4]);Q('textarea')[0].value=s;Q('.foot .btn')[0].click();await wait(()=>Q('.foot .btn').some(b=>b.textContent==='Xong'));Q('.foot .btn').find(b=>b.textContent==='Xong').click();await wait(()=>acc!==null);return 'ok'}
      else{const right=x.t==='mcq'?x.opts[0]:x.t==='tfng'?['Đúng','Sai','Bài không nói tới']['TFN'.indexOf(x.f[1])]:x.t==='stress'?`Âm tiết ${syl(x.w[4])[1]}`:x.t==='odd'?x.x[2][0].replace(/_/g,''):x.q[1][0],o=Q('.opt'),e=el('<i></i>');e.innerHTML=right;const i=o.findIndex(z=>z.textContent.trim()===e.textContent.trim());if(i<0)throw 'không thấy đáp án '+k+' '+right;o[good?i:(i?0:1)].click()}
      const f=await wait(()=>document.querySelector('.foot.ok,.foot.no'));const r=f.classList.contains('ok');document.querySelector('.play .foot .btn').click();document.querySelectorAll('.play').forEach(z=>z.remove());playing=null;return r===good?'ok':'chấm nhầm '+JSON.stringify(x).slice(0,300)}"""
    ks=g.evaluate("Object.keys(DRILL)")
    for k in ks:
        for good in (True,False):
            for _ in range(4):
                r=g.evaluate(SOLVE,[k,good]); assert r=='ok',(k,good,r)
    print(len(ks),'dạng luyện: chấm đúng và sai đều chuẩn',flush=True)
    for k in ('ears1','ears2','duo','tfng','cloze','err','seq','sort','stress','odd','xform'):
        g.evaluate(f"play([drillEx('{k}','B1')],{{title:'x',onEnd(){{}}}})"); g.wait_for_timeout(150); shot('80-'+k); g.evaluate("document.querySelectorAll('.play').forEach(z=>z.remove());playing=null;stopSeq()")
    # dựng mỗi đề 12 lần
    r=g.evaluate("""()=>{const o={};for(const k in EXAMS){let lo=1e9,hi=0;for(const lv of LV){P.lv=lv;for(let i=0;i<3;i++){const S=EXAMS[k].f();let n=0;for(const s of S){if(!s.pages.length)throw k+' phần rỗng '+s.n;for(const p of s.pages)for(const q of p.qs){n++;if(q.o){if(new Set(q.o).size!==q.o.length||!(q.a>=0&&q.a<q.o.length)||q.o.some(x=>!x))throw k+JSON.stringify(q)}else if(q.k==='type'){if(!q.ans.length)throw k}else if(!q.x)throw k}}lo=Math.min(lo,n);hi=Math.max(hi,n)}}o[k]=[lo,hi]}P.lv='B1';return o}"""); print('số câu mỗi đề',r); 
    q=g.evaluate("""()=>{const o=[];for(const k in FAMILY){const F=FAMILY[k];for(const id of [...F.full,...F.part])for(const t of F.lv?LV:[0,1,2])for(let i=0;i<4;i++){const S=id==='cefr'?EXAMS[id].f(t):EXAMS[id].f(...TIER[F.lv?1:t]);const n=S.reduce((a,s)=>a+s.pages.reduce((x,p)=>x+p.qs.length,0),0);if(!n||S.some(s=>!s.pages.length))o.push([id,t,n]);const min={toeic:42,toeicx:115,toeic_l:19,toeic_r:22,toeic_g:19,ielts_l:9,ielts_r:15,vstep_l:12,vstep_r:12,thpt:36,thpt_c:16,thpt_r:12,vao10:38,vao10_p:12,vao10_g:19,vao10_w:8}[id];if(min&&n<min)o.push([id,t,n]);for(const s of S)for(const p of s.pages)for(const q of p.qs)if(q.o&&new Set(q.o).size!==q.o.length)o.push([id,JSON.stringify(q.o)])}}return o.slice(0,12)}"""); assert not q,q
    # đề mục tiêu cao có nhiều bài B2 hơn đề mục tiêu thấp
    q=g.evaluate("(()=>{const c=t=>{let n=0,m=0;for(let i=0;i<6;i++)for(const s of EXAMS.toeic_r.f(...TIER[t]))for(const p of s.pages)if(p.doc){m++;n+=p.doc.lv==='B2'}return n/m};return [c(0),c(2)]})()"); assert q[0]==0 and q[1]>.9,q
    assert r['thpt']==[40,40] and r['cefr'][0]>=20 and r['toeicx'][0]>=130 and r['vao10'][0]>=36,r
    g.evaluate("tab='rev';render()"); shot('81-on-thi'); g.click('[data-ex]'); shot('82-phong-thi'); g.click('[data-f=vao10]'); shot('82b-muc-tieu'); g.click('[data-t="1"]'); g.click('[data-e=vao10]'); shot('83-gioi-thieu'); g.click('[data-y]'); g.wait_for_selector('.exam .qx'); shot('84-lam-bai')
    # làm đúng 30 câu đầu, tạm dừng, làm tiếp, nộp bài
    g.evaluate("(()=>{let n=0;for(const p of Exam.saved().secs[0].pages)n+=p.qs.length;window.__n=n})()"); tot=g.evaluate("__n"); n=0
    while n<30:
        for i in range(g.locator('.exam .qx').count()):
            n+=1; S=g.evaluate("[Exam.saved().p]")[0]
            q=g.evaluate(f"(()=>{{const p=Exam.saved().secs[0].pages[{S}];return p.qs[{i}]}})()")
            w=g.locator('.exam .qx').nth(i)
            if q['k']=='type': w.locator('input').fill(q['ans'][0]); w.locator('input').blur()
            else: w.locator('.opt').nth(q['a']).click()
        g.click('.exam [data-f]') if n<30 else None
    g.click('.exam [data-x]'); g.click('.sheet .bad'); g.wait_for_selector('.v-rev'); g.click('[data-ex]'); g.click('.sheet [data-go]'); g.wait_for_selector('.exam .qx'); g.click('.exam [data-l]'); assert g.locator('.qmap .on').count()>=30; shot('85-danh-sach'); g.click('.sheet [data-e]'); g.click('.sheet .bad'); g.wait_for_selector('.exs'); sc=g.inner_text('.exs'); shot('86-diem'); assert float(sc.replace(',','.'))>=7 and float(sc.replace(',','.'))<10,sc; assert g.evaluate("P.ex.length===1&&!Exam.saved()")
    g.click('.endv .foot .btn >> nth=0'); g.wait_for_selector('.rvw .card'); shot('87-loi-giai'); g.click('.setv [data-x]')
    # hết giờ thì tự chuyển phần và tự nộp
    g.evaluate("P.ex=[];Exam.start('sw')"); g.wait_for_selector('.exam'); g.evaluate("Exam.saved()"); g.wait_for_selector('.qx textarea'); g.fill('.qx textarea','I usually get up at six and have breakfast with my family because I like quiet mornings.'); g.evaluate("document.querySelector('.qx textarea').dispatchEvent(new Event('change'))"); shot('88-noi-viet')
    g.evaluate("(()=>{const s=Exam.saved();document.querySelectorAll('.exam').forEach(x=>x.remove());s.secs.forEach(z=>{z.left=2});Exam.run(s)})()"); g.wait_for_selector('.exs',timeout=15000); g.click('.endv .foot .btn >> nth=0'); g.wait_for_selector('.rvw details'); g.click('.setv [data-x]')
    # bản sao lưu giữ lịch sử thi, bỏ dữ liệu rác
    assert g.evaluate("(()=>{P.ex.push(['x',1,'a',5],['constructor',1,'a',5]);const c=cleanP({...P,miss:[],seen:[]});return c.ex.length===1&&c.ex[0][0]==='sw'})()")
    g.evaluate("P.ex=P.ex.filter(x=>x[0]==='sw')")
    # màn nhỏ, màn ngang
    for vw,vh in ((320,568),(844,390),(820,1180)):
        g.set_viewport_size(dict(width=vw,height=vh))
        for k in ks+['@toeic','@thpt']:
            g.evaluate(f"Exam.start('{k[1:]}')" if k[0]=='@' else f"play([drillEx('{k}','B2')],{{title:'x',onEnd(){{}}}})"); g.wait_for_timeout(120); g.evaluate("document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}})")
            bad=g.evaluate("""()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('tràn ngang');for(const e of document.querySelectorAll('.play button,.play p,.play input')){const r=e.getBoundingClientRect();if(r.width&&(r.right>innerWidth+1||r.left<-1)&&!e.closest('.gbg'))o.push('lệch '+e.textContent.slice(0,20))}const s=document.querySelector('.play .stage');if(s&&s.clientHeight<110)o.push('vùng bài '+s.clientHeight);return o}"""); assert not bad,(vw,k,bad)
            g.evaluate("document.querySelectorAll('.play').forEach(z=>z.remove());playing=null;stopSeq()")
    print('đề thi, tạm dừng, hết giờ, lời giải, mọi cỡ màn hình: đạt'); assert not er,er[:3]; print('lỗi JS: không'); b.close()
