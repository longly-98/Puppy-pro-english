"""Chạy thử theo nhịp thật: chờ giữa các câu, màn chuyển tiếp mỗi 5 câu, nhạc im khi có giọng đọc, luật chơi, King Claw, tên tiếng Anh."""
import os,re
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O='/tmp/shots/'; er=[]
STUB="window.PuppyNative={call(s){const m=JSON.parse(s);setTimeout(()=>{if(m.c==='caps')__native({ev:'caps',tts:true,stt:true,os:'android',shell:4});if(m.c==='say')__native({ev:'tts',id:m.id})},m.c==='say'?700:1)}};"
VI=re.compile('[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]',re.I)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None); cx=b.new_context(viewport=dict(width=390,height=844)); cx.add_init_script(STUB); cx.route('https://**',lambda r:r.abort()); g=cx.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.goto('file://'+R+'/www/index.html'); shot=lambda n:g.screenshot(path=O+n+'.png')
    g.evaluate("open_('t');P.lv=P.flt='A2';P.ck={d:day(),n:1};save();start()"); g.wait_for_selector('.pln'); g.wait_for_timeout(500); shot('C1-learn'); assert g.locator('[data-lv],[data-tr]').count()==0
    # tên bài, chặng, tab, trò chơi, đề thi, dạng luyện, đoạn văn, truyện, huy hiệu đều là tiếng Anh
    n=g.evaluate("[...road('A2',30).next.map(u=>u.en),...STEPS.map(s=>s[0]),...TABS.map(t=>t[1]),...GAMES.filter(x=>!x.off).map(x=>x.n),...Object.values(EXAMS).map(e=>e.n),...Object.values(FAMILY).map(e=>e.n),...Object.values(DRILL).map(e=>e.n),...[...DOC,...CLO].flatMap(d=>[d.t,d.k]),...[...DLG,...TLK].map(d=>d.t),...SAGA.flatMap(c=>[c.n,...c.e.map(e=>e.t)]),...BADGES.map(b=>b[2]),...PAT.map(x=>x.n),...UNITS.map(u=>u.g[0]),...BOSSES.map(b=>b[1]),...Object.values(LEVELS).map(l=>l.n),...TRACKS.map(t=>t.n),...Object.values(BREED).map(x=>x.n),...Object.values(WEAR).map(x=>x.n),...Object.values(DECO).map(x=>x.n)]"); bad=[x for x in n if VI.search(x) and x not in ('Phú Quốc','Cozy Café','Liver Pâté','Nón Lá Hat')]; assert not bad,bad[:12]; print(len(n),'tên tiếng Anh: đạt',flush=True)
    # chờ giữa hai câu và màn chuyển tiếp
    Q="Array.from({length:11},(_,i)=>({t:'mcq',kick:'Chọn từ đúng',q:'Question '+(i+1)+' ___',opts:['right','wrong a','wrong b']}))"
    g.evaluate(f"play({Q},{{title:'x',onEnd(){{window.__end=1}}}})")
    for i in range(1,12):
        g.wait_for_function(f"(document.querySelector('.play .big')||{{}}).textContent==='Question {i} ____'",timeout=9000); g.evaluate("[...document.querySelectorAll('.play .opt')].find(o=>o.textContent==='right').click()"); g.wait_for_timeout(60); t0=g.evaluate("performance.now()"); g.evaluate("document.querySelector('.play .foot .btn').click()")
        if i in (5,10): g.wait_for_selector('.brk'); g.wait_for_timeout(900); shot(f'C2-nghi-{i}'); assert g.evaluate("!document.querySelector('.play .stage').innerText.includes('Question %d')"%(i+1)); g.wait_for_selector('.brk',state='detached',timeout=6000)
        if i<11: g.wait_for_function(f"(document.querySelector('.play .big')||{{}}).textContent==='Question {i+1} ____'",timeout=9000); d=g.evaluate("performance.now()")-t0; assert d>(1700 if i in (5,10) else 580),(i,d)
    print('nhịp câu hỏi và màn chuyển tiếp: đạt',flush=True); g.wait_for_function('window.__end'); g.evaluate("document.querySelectorAll('.play').forEach(x=>x.remove());playing=null;render()")
    # nhạc im khi đọc, đọc xong nhạc trở lại
    g.mouse.click(5,300); g.evaluate("Snd.init();P.set.mus=.5;Snd.vol()"); g.wait_for_timeout(900); a=g.evaluate("Snd.mg.gain.value"); g.evaluate("void Voice.say('Hello there my friend',false,1,'boss')"); g.wait_for_timeout(350); m=g.evaluate("Snd.mg.gain.value"); g.wait_for_timeout(2600); z=g.evaluate("Snd.mg.gain.value"); assert a>.2 and m<.02 and z>.2,(a,m,z); print('nhạc nhường giọng đọc: đạt',flush=True)
    # luật chơi và King Claw: một trùm, đi hết ba chặng
    g.evaluate("GAMES[11].run()"); g.wait_for_selector('.how li'); g.wait_for_timeout(500); shot('C3-luat'); g.click('.difs [data-d="0"]'); g.wait_for_selector('.play .stage .btn',timeout=9000); ph=set(); k=0
    while k<40 and not g.locator('.endv,.cov.out').count():
        k+=1
        if g.locator('.play .stage .opt:not([disabled])').count():
            a=g.inner_text('.gask'); ph.add(a)
            if k<4: g.wait_for_timeout(250); shot(f'C4-king-{k}')
            t=g.evaluate("performance.now()"); r=g.evaluate("""()=>{const q=document.querySelector('.play [data-q]').innerText.trim(),O=[...document.querySelectorAll('.play .stage .opt')];window.__n=(window.__n||0)+1;const w=gamePool().find(x=>x.w[0]===q||x.w[1]===q),a=w&&(w.w[0]===q?w.w[1]:w.w[0]);(O.find(o=>o.textContent===a)||O[0]).click();return 1}"""); g.wait_for_selector('.gfb'); assert g.locator('.play .stage .btn').count()==1; g.wait_for_timeout(420); g.evaluate("[...document.querySelectorAll('.play .stage .btn')].pop().click()")
        elif g.locator('.play .stage .btn').count(): g.evaluate("document.querySelector('.play .stage .btn').click()")
        g.wait_for_timeout(120)
    g.wait_for_selector('.endv',timeout=9000); assert len(ph)>=1 and k>4,(ph,k); print('King Claw:',k,'lượt,',sorted(ph),flush=True); g.wait_for_selector('.endv .foot .btn',timeout=12000); g.evaluate("document.querySelectorAll('.play,.cov').forEach(x=>x.remove());playing=null;tab='game';render()"); g.wait_for_timeout(500); shot('C5-games')
    for i,G in enumerate(g.evaluate("GAMES.map(x=>x.off?'':x.id)")):
        if not G or G=='boss': continue
        g.evaluate(f"GAMES[{i}].run()"); g.wait_for_selector('.how li'); g.click('.difs [data-d="1"]'); g.wait_for_function("document.querySelector('.play .gask')&&document.querySelector('.play .gask').textContent",timeout=9000); g.wait_for_timeout(500); shot('C6-'+G); assert g.evaluate("document.querySelector('.play header').getBoundingClientRect().right<=innerWidth+1"); g.evaluate("playing.leave()"); g.wait_for_timeout(100)
    g.evaluate("tab='extra';render()"); g.wait_for_timeout(500); shot('C7-extra'); g.evaluate("examHub()"); g.wait_for_timeout(300); shot('C8-thi'); g.click('[data-f=toeic]'); g.wait_for_timeout(300); shot('C9-toeic'); g.evaluate("document.querySelectorAll('.veil').forEach(x=>x.remove());settings(0,'Sound & Music')"); g.wait_for_timeout(400); shot('C10-settings'); assert not er,er[:3]; print('mọi trò, Extra, phòng thi, cài đặt: đạt'); b.close()
