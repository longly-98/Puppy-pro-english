"""Chạy thử: truyện (mọi nhánh), đấu trùm thắng và thua, tự chỉnh tốc độ, kế hoạch ngày, nước rút, lên mức, trộn dữ liệu, mọi cỡ màn hình."""
import os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O='/tmp/shots/'; os.makedirs(O,exist_ok=True); er=[]
STUB="window.PP_FAST=1;window.PuppyNative={call(s){const m=JSON.parse(s);setTimeout(()=>{if(m.c==='caps')__native({ev:'caps',tts:true,stt:true,os:'android'});if(m.c==='say')__native({ev:'tts',id:m.id});if(m.c==='hear'){const t=document.querySelector('.ask_ [data-w]');__native({ev:'stt',alts:[t?t.textContent:'hello']})}},1)}};"
HOOK="addEventListener('DOMContentLoaded',()=>{for(const k in EX){const f=EX[k];EX[k]=(b,x,c)=>{window.__ex=x;window.__c=c;return f(b,x,c)}}});"
SAGA_="""async([n,ci])=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const x=NODES[n];Saga.run(n);let k=0;while(document.querySelector('.saga')&&k++<1500){const f=document.querySelector('.saga .foot'),B=[...f.querySelectorAll('.btn')],nx=B.find(b=>b.textContent==='Xem tiếp'),op=[...f.querySelectorAll('.opt')];
  if(nx)nx.click();else if(op.length&&!f.firstElementChild.dataset.k)op[ci%op.length].click();else{const c=[...document.querySelectorAll('.ask_')].pop();if(c){const o=c.querySelectorAll('.opt:not([disabled])');if(o.length)[...o].find(e=>e.textContent===el('<i>'+__ex.opts[0]+'</i>').textContent).click();else if(c.querySelector('.pool')){const W=__ex.en.replace(/[.,!?]/g,'').split(' ');for(const q of W){const t=[...c.querySelectorAll('.pool .tile:not(.gone)')].find(t=>t.textContent===q);if(t)t.click()}const b=B.find(b=>b.textContent==='Kiểm tra');if(b)b.click()}}}await w(4)}
  await w(30);return [k,!!document.querySelector('.endv'),Saga.st().e,Saga.st().s[n],document.querySelector('.endv')?0:(document.querySelector('.saga .chat')||document.body).innerText.slice(-300)+'|'+(document.querySelector('.saga .foot')||{}).outerHTML]}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None); cx=b.new_context(viewport=dict(width=390,height=844)); cx.add_init_script(STUB+HOOK); cx.route('https://**',lambda r:r.abort()); g=cx.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.goto('file://'+R+'/www/index.html'); shot=lambda n:g.screenshot(path=O+n+'.png'); clr=lambda:g.evaluate("stopSeq();document.querySelectorAll('.play,.veil').forEach(x=>x.remove());playing=null;render()")
    calm=lambda:(g.wait_for_timeout(120),g.evaluate("document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}})"))
    g.evaluate("open_('t');P.lv=P.flt='A2';P.ck={d:day(),n:1};P.set.mus=0;save();start()"); g.wait_for_selector('.pln'); calm(); g.screenshot(path=O+'90-home.png',full_page=False)
    # truyện: mọi tập với hai nhánh, nhiệm vụ
    for n in range(20):
        if g.evaluate(f"!!NODES[{n}].m"):
            g.evaluate(f"Saga.play({n})")
            for t in range(4):
                g.wait_for_function(f"[...document.querySelectorAll('.play .foot .opt')].some(o=>o.textContent===NODES[{n}].m.t[{t}][2][0])"); g.evaluate(f"[...document.querySelectorAll('.play .foot .opt')].find(o=>o.textContent===NODES[{n}].m.t[{t}][2][0]).click()"); g.wait_for_timeout(30)
            g.wait_for_selector('.endv',timeout=9000); assert g.evaluate("Saga.st().e")==n+1
        else:
            for ci in (0,1) if n!=18 else (0,1,2):
                r=g.evaluate(SAGA_,[n,ci]); assert r[1] and r[2]==n+1 and r[3]==3,(n,ci,r); clr()
        clr()
    assert g.evaluate("P.miss.length")==48; print('truyện 20 chặng, mọi nhánh: đạt',flush=True)
    g.evaluate("P.sg={e:1,s:{0:3},c:{}};P.miss=[];render();Saga.cover(1)"); calm(); shot('91-bia'); clr(); g.evaluate("PP_FAST=0;P.set.sau=0;Saga.run(6)"); g.wait_for_timeout(500)
    for _ in range(5):
        g.evaluate("(document.querySelector('.saga .foot .btn')||document.querySelector('.saga .pool .tile:not(.gone)')||document.body).click()"); g.wait_for_timeout(260)
    shot('92-truyen'); clr(); g.evaluate("PP_FAST=1;Saga.run(1)"); g.evaluate("PP_FAST=1;P.set.sau=1;Saga.hub()"); calm(); shot('93-chuong'); clr(); 
    # đấu trùm: thắng, thua
    F="""async good=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const B=Boss.set();window.__B=B;Boss.fight(B);let k=0;while(document.querySelector('.fight')&&k++<900){const f=document.querySelector('.play .foot');if(/ ok| no/.test(f.className)){[...f.querySelectorAll('.btn')].pop().click()}else if(window.__c&&__c.live()){const x=__ex;if(good){__c.done(true,{k:x.k})}else{__c.done(false,{k:x.k})}}await w(4)}await w(20);return [B.left.length,B.left.filter(u=>isDone(u.id)).length,!!document.querySelector('.endv')]}"""
    a=g.evaluate(F,False); assert a[1]==0 and a[2],a; calm(); shot('94-thua'); clr(); a=g.evaluate(F,True); assert a[0]==5==a[1] and a[2],a; calm(); shot('95-thang'); clr(); assert g.evaluate("Boss.set().k")==1 and g.evaluate("P.n.boss")==1
    g.evaluate("Boss.fight(Boss.set())"); calm(); shot('96-dau'); clr(); g.evaluate("Boss.intro()"); calm(); shot('97-trum'); clr()
    r=g.evaluate("""()=>{const o=[];const tr=P.tr;for(const t of ['gt','it','lg']){P.tr=t;for(let i=0;i<30;i++){const B=Boss.set(),L=Boss.build(B);if(L.length!==15)o.push(t+L.length);for(const x of L)if(x.opts&&new Set(x.opts).size!==x.opts.length)o.push(JSON.stringify(x.opts))}}for(let z=0;z<9;z++){P.tr='it';Boss.set().left.forEach(u=>P.done[u.id]=[1,1,1,1,1])}const B=Boss.set();o.push(...(Boss.build(B).length===15&&B.left.length===5?[]:['nối dài']));P.tr=tr;return o}"""); assert not r,r
    print('đấu trùm: đạt',flush=True)
    # tự chỉnh tốc độ: đúng nhanh thì ngắn lại, biết từ rồi thì bỏ qua, vấp hai lần thì có bài nhắc
    T="""async([fast,known])=>{const w=ms=>new Promise(r=>setTimeout(r,ms));P.done={};P.srs={};const u=genUnit('A2',3);let n=0,k=0,inf=0;P.set.ad=fast?1:0;startStep(u,0);while(document.querySelector('.play:not(.endv)')&&k++<1500){const f=document.querySelector('.play .foot');if(/ ok| no/.test(f.className)){[...f.querySelectorAll('.btn')].pop().click();}else{const kb=[...f.querySelectorAll('.btn')].find(b=>b.textContent.startsWith('Tôi biết'));if(known&&kb){kb.click();n++}else if(window.__c&&__c.live()){const x=__ex;n++;if(x.t==='card'||x.t==='info'||x.t==='essay'||x.t==='talkf')__c.next();else __c.done(true,{k:x.k})}}await w(3)}await w(20);return [n,u.ks.filter(z=>P.srs[z]&&P.srs[z][0]>=3).length]}"""
    s=g.evaluate(T,[False,False]); clr(); q=g.evaluate(T,[True,False]); clr(); h=g.evaluate(T,[True,True]); clr(); print('số màn bài từ vựng: thường',s[0],'| đúng nhanh',q[0],'| đã biết từ',h[0],flush=True); assert q[0]<=s[0]-3 and h[0]<=s[0]*.75 and h[1]==10,(s,q,h)
    r=g.evaluate("""async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));P.set.ad=1;const u=genUnit('A2',4);startStep(u,1);let k=0,seen=0;while(document.querySelector('.play:not(.endv)')&&k++<900){const f=document.querySelector('.play .foot');const kk=(document.querySelector('.play .kick')||{}).textContent;if(kk==='Cùng xem lại mẫu này'){seen=1;break}if(/ ok| no/.test(f.className))[...f.querySelectorAll('.btn')].pop().click();else if(__c.live()){if(['info','card','essay','talkf'].includes(__ex.t))__c.next();else __c.done(false,{k:__ex.k})}await w(3)}return seen}"""); assert r==1; clr(); print('tự chỉnh tốc độ: đạt',flush=True)
    # kế hoạch ngày theo liều, đánh dấu xong và thưởng một lần
    for d,m in ((20,5),(60,15),(150,40)):
        g.evaluate(f"P.goal={d};render()"); print(m,'phút:',g.evaluate("Plan.get().it.map(x=>x[0]+(x[1]?':'+x[1]:'')).join(', ')"))
    g.click('[data-ds="20"]'); assert g.evaluate("(()=>{P.pl=null;const b=P.bone,p=Plan.get();let r=[];p.it.forEach(x=>{r=r.concat(Plan.tick(x[0],x[1]))});return r.length===1&&P.bone===b+15&&Plan.tick('step').length===0})()"); g.evaluate("save();render()"); assert g.locator('.pl_.dn').count()>=1; g.evaluate("P.goal=150;P.pl=null;render()"); g.evaluate("document.querySelector('.pln').scrollIntoView()"); calm(); shot('98-ke-hoach')
    assert g.evaluate("(()=>{for(const x of Plan.get().it){const r=Plan.row(x);if(!r[0]||!r[1]||!r[2])return JSON.stringify(x)}return 1})()")==1
    # nước rút
    g.evaluate("tab='extra';render()"); calm(); shot('B9-extra'); g.click('[data-x=sprint]'); g.click('[data-k=thpt]'); g.click('[data-t="8"]'); calm(); shot('99-lap'); g.click('.sheet [data-y]'); g.wait_for_selector('.spd'); assert g.evaluate("Sprint.exam(P.sp)&&Plan.get().it[0].join()==='exam,thpt,0'"); clr()
    g.evaluate("P.sp.d0=day()-8;P.hist[day()-8]=P.hist[day()-6]=P.hist[day()-3]=30;P.ex=[['thpt',day()-8,'5,25',52],['thpt',day()-2,'6,5',65]];Plan.tick('exam','thpt');Sprint.open()"); calm(); shot('99b-nuoc-rut'); assert not g.evaluate("Sprint.exam(P.sp)"); clr(); g.evaluate("P.sp.d0=day()-20;Sprint.open()"); assert 'Đã hết 14 ngày' in g.inner_text('.sheet'); clr(); g.evaluate("P.sp=null;render()"); print('kế hoạch, nước rút: đạt')
    # lên mức sau khi đạt bài kiểm tra trình độ
    g.evaluate("(()=>{const S={id:'cefr',lv:'A2',i:0,p:0,t0:0,secs:EXAMS.cefr.f()};S.secs.forEach(s=>s.pages.forEach(p=>p.qs.forEach(q=>q.v=q.a)));Exam.finish(S)})()"); g.click('text=Lên thẳng mức B1'); assert g.evaluate("P.lv")=='B1'
    # sao lưu và trộn
    assert g.evaluate("""(()=>{P.sg={e:7,s:{0:3,99:5},c:{mail:'tell',x:'1'}};P.dk={err:.4,constructor:1};P.sp={k:'toeic',n:14,tg:600,d0:day()};const c=cleanP({...P,seen:[]});const A={...JSON.parse(JSON.stringify(P)),pet:P.pet},B=JSON.parse(JSON.stringify(A));A.sg={e:9,s:{1:2},c:{spk:'yes'}};A.n.boss=4;delete B.n.boss;const m=mergeP(A,B,{xp:0,spent:0,bone:0});return [c.sg.e===7&&!c.sg.c.x&&!c.sg.s[99]&&c.dk.err===.4&&!Object.keys(c.dk).includes('constructor')&&c.sp.tg===600,m.sg.e===9&&m.sg.s[0]===3&&m.sg.c.mail==='tell'&&m.n.boss===4]})()""")==[True,True]
    # mọi cỡ màn hình
    for vw,vh in ((320,568),(390,844),(844,390),(820,1180)):
        g.set_viewport_size(dict(width=vw,height=vh))
        for k,js in dict(home="render()",hub="Saga.hub()",bia="Saga.cover(3)",truyen="P.set.sau=0;Saga.run(8)",trum="Boss.intro()",dau="Boss.fight(Boss.set())",rut="P.sp=null;Sprint.open()").items():
            clr(); g.evaluate('()=>{'+js+'}'); calm()
            bad=g.evaluate("""()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('tràn ngang '+document.documentElement.scrollWidth);const R=document.querySelector('.veil')||document.querySelector('.play')||document.querySelector('#app');for(const e of R.querySelectorAll('button,p,h2,b')){const r=e.getBoundingClientRect();if(r.width&&(r.right>innerWidth+1||r.left<-1)&&!e.closest('.chips,.gbg'))o.push('lệch '+e.textContent.slice(0,24));if(e.tagName==='BUTTON'&&r.width&&r.height<38&&!e.closest('.chips,.txt-en'))o.push('thấp '+(r.height|0)+' '+e.textContent.slice(0,20))}const s=document.querySelector('.play .stage');if(s&&!document.querySelector('.setv')&&s.clientHeight<110)o.push('vùng bài '+s.clientHeight);return o}"""); assert not bad,(vw,k,bad[:5])
            if vw!=390: shot(f'9z-{vw}-{k}')
    print('mọi cỡ màn hình: đạt'); assert not er,er[:3]; print('lỗi JS: không'); b.close()
