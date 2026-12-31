"""Chạy thử app trên Chromium (FULL=1 để chạy cả 35 bài, khoảng 9 phút): python3 scripts/e2e.py [thư mục ảnh]. Cần playwright."""
import sys, os, json, glob, re
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SH=sys.argv[1] if len(sys.argv)>1 else '/tmp/shots'; os.makedirs(SH,exist_ok=True)
STUB="""window.PP_FAST=1;window.__said=[];window.PuppyNative={call(s){const m=JSON.parse(s);setTimeout(()=>{if(m.c==='caps')__native({ev:'caps',tts:true,stt:true,os:'android'});if(m.c==='say'){__said.push(m.text);__native({ev:'tts',id:m.id})}if(m.c==='hear'){const t=document.querySelector('[data-w]');__native({ev:'stt',alts:[window.__speech||(t?t.textContent:'hello')]})}},1)}};"""
HOOK="""addEventListener('DOMContentLoaded',()=>{for(const k in EX){const f=EX[k];EX[k]=(b,x,c)=>{window.__ex=x;return f(b,x,c)}}});"""
errs=[]
def solve(pg, limit=60):
    """Trả lời đúng mọi bài trong màn làm bài đang mở"""
    kinds=set()
    for _ in range(limit):
        if pg.locator('h1').count() and pg.locator('.play .stat').count(): return kinds
        r=pg.evaluate("""()=>{const S=s=>document.querySelector('.play '+s),A=s=>[...document.querySelectorAll('.play '+s)];
          const foot=S('.foot');if(foot.className.match(/ ok| no/)){const t=foot.className;[...foot.querySelectorAll('.btn')].pop().click();return 'next'+t}
          const k=(S('.kick')||{}).textContent||'';const btn=t=>[...foot.querySelectorAll('.btn')].find(b=>b.textContent.includes(t));
          if(btn('Đã nhớ')){btn('Đã nhớ').click();return 'card'} if(btn('Vào luyện tập')){btn('Vào luyện tập').click();return 'info'}
          if(btn('Xong')){btn('Xong').click();return 'essay-done'}
          {const x=window.__ex||{},O=A('.opt'),hit=t=>{const e=el('<i></i>');e.innerHTML=t;const o=O.find(z=>z.textContent.trim()===e.textContent.trim());if(!o)return 'STUCK '+x.t+' '+t;o.click();return x.t};
          if(x.t==='err'){A('.errb')[x.x[1].findIndex(p=>p[1])].click();return 'err'}
          if(x.t==='ears'){O.find(o=>o.querySelector('.et_').textContent.trim()===x.opts[0]).click();return 'ears'}
          if(x.t==='cloze'){x.d.g.forEach((g,i)=>{A('.gapb')[i].click();A('.opt').find(o=>o.textContent.trim()===g[0]).click()});btn('Kiểm tra').click();return 'cloze'}
          if(x.t==='xform'){S('textarea').value=x.x[3][0];btn('Kiểm tra').click();return 'xform'}
          if(x.t==='hfill'){S('input').value=x.w[5];btn('Kiểm tra').click();return 'hfill'}
          if(x.t==='seq'){for(let i=1;i<x.x.length;i++)S(`.sq[data-i="${i}"]`).click();btn('Kiểm tra').click();return 'seq'}
          if(x.t==='sort'){const w=S('[data-w]');if(!w)return 'wait';const g=x.g.find(q=>q[1].includes(w.textContent));if(!g)return 'wait';O.find(o=>o.dataset.g===g[0]).click();return 'sort'}
          if(x.t==='talkf'){S('textarea').value=x.x[4];btn('Kiểm tra').click();return 'talkf'}
          if(x.t==='tfng')return hit(['Đúng','Sai','Bài không nói tới']['TFN'.indexOf(x.f[1])]);
          if(x.t==='stress')return hit('Âm tiết '+syl(x.w[4])[1]);
          if(x.t==='odd')return hit(x.x[2][0].replace(/_/g,''));
          if(x.t==='read4'||x.t==='duo')return hit(x.q[1][0]);}
          if(k.startsWith('Ghép')){const L=A('[data-l]:not(.off)'),l=L[0];if(!l)return 'wait';l.click();S(`[data-r="${l.dataset.l}"]`).click();return 'match'}
          if(k.startsWith('Xếp thành')){const vi=S('.big').textContent;const s=[window.__ex.en];for(const w of s[0].replace(/[.,!?]/g,'').split(' ')){[...A('.pool .tile:not(.gone)')].find(t=>t.textContent===w).click()}btn('Kiểm tra').click();return 'order'}
          if(k.startsWith('Điền')){const vi=A('.mut')[0].textContent;S('input').value=window.__ex.ans;btn('Kiểm tra').click();return 'type'}
          if(k.startsWith('Nghe và chép')){S('textarea').value=__said[__said.length-1];btn('Kiểm tra').click();return 'dic'}
          if(k.startsWith('Viết câu')){S('textarea').value=window.__ex.en;btn('Kiểm tra').click();return 'tr'}
          if(k.startsWith('Đọc to')){return 'speak'}
          if(k.startsWith('Viết tự do')||k.startsWith('Nói tự do')){S('textarea').value=window.__ex.w[2];btn('Kiểm tra').click();return 'essay'}
          const O=A('.opt'),X=window.__ex;let ans=X&&X.opts?el('<i>'+X.opts[0]+'</i>').textContent:null;
          if(!ans)return 'STUCK '+k;
          const h=O.find(o=>o.textContent===ans);if(!h)return 'STUCK '+k+' | '+q;h.click();return 'mcq'}""")
        if r.startswith('STUCK'): raise SystemExit(r)
        if ' no' in r: raise SystemExit('Đáp án đúng bị chấm sai: '+pg.inner_text('.foot')+pg.inner_text('.stage'))
        kinds.add(r.split()[0]); pg.wait_for_timeout(12)
    raise SystemExit('Không kết thúc: '+pg.inner_text('.play'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
    cx=b.new_context(viewport=dict(width=390,height=844),device_scale_factor=2,locale='vi-VN'); cx.add_init_script(STUB+HOOK); pg=cx.new_page()
    pg.route('https://*.supabase.co/**',lambda r:r.abort()); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'music/' not in m.text and 'Failed to load resource' not in m.text and 'supabase' not in m.text else None)
    pg.goto('file://'+ROOT+'/www/index.html'); shot=lambda n,**k:(pg.wait_for_timeout(250),pg.screenshot(path=f'{SH}/{n}.png',**k))
    shot('01-dang-nhap'); pg.fill('[name=u]','lan_98'); pg.fill('[name=p]','123'); pg.click('form .btn'); pg.wait_for_function("document.querySelector('.err').textContent"); 
    pg.fill('[name=p]','puppy123'); pg.click('form .btn'); pg.wait_for_selector('.code'); code=pg.inner_text('.code'); pg.click('.sheet .btn')
    shot('02-trinh-do'); pg.click('[data-test]'); solve(pg,40) if False else None
    for _ in range(40):
        if pg.locator('.play').count()==0: break
        pg.evaluate("""()=>{const f=document.querySelector('.play .foot');if(/ ok| no/.test(f.className))return f.querySelector('.btn').click();const q=document.querySelector('.play .big').textContent.replaceAll('____','___');for(const l of LV)for(const x of PLACE[l])if(x[0]===q){const good=l==='A1'||l==='A2';[...document.querySelectorAll('.play .opt')].find(o=>(o.textContent===x[1][0])===good).click()}}"""); pg.wait_for_timeout(10)
    assert 'B1' in pg.inner_text('h1'), pg.inner_text('#app'); shot('03-xep-lop')
    pg.click('.btn.alt'); pg.click('[data-l=A1]'); shot('04-muc-tieu'); pg.click('.wrap>.btn'); shot('05-trang-chinh'); 
    pg.evaluate("startStep(UNITS[0],0)"); shot('06-the-tu'); solve(pg); shot('07-ket-qua'); pg.click('.foot .btn.alt')
    # làm mọi chặng của mọi bài
    kinds=set(); n=pg.evaluate('UNITS.length'); do=range(n) if os.environ.get('FULL') else [3,21]
    for ui in do:
        for si in (0,1,2,4):
            pg.evaluate(f"startStep(UNITS[{ui}],{si})"); kinds|=solve(pg)
            pg.evaluate("document.querySelectorAll('.play').forEach(x=>x.remove());render()")
        pg.evaluate(f"talk(UNITS[{ui}])")
        for t in range(pg.evaluate(f'UNITS[{ui}].d.t.length')):
            pg.wait_for_function(f"document.querySelectorAll('.play .foot .opt').length&&[...document.querySelectorAll('.play .foot .opt')].some(o=>o.textContent===UNITS[{ui}].d.t[{t}][2][0])")
            if ui==3 and t==1:
                pg.evaluate(f"[...document.querySelectorAll('.play .foot .opt')].find(o=>o.textContent===UNITS[{ui}].d.t[{t}][3][0][0]).click()"); pg.wait_for_timeout(450); shot('08-doi-dap')
            pg.evaluate(f"[...document.querySelectorAll('.play .foot .opt')].find(o=>o.textContent===UNITS[{ui}].d.t[{t}][2][0]).click()")
        pg.wait_for_selector('.play h1'); pg.evaluate("document.querySelectorAll('.play').forEach(x=>x.remove());render()")
    print('đã chạy',len(do),'bài; dạng bài:',sorted(kinds),flush=True)
    pg.evaluate('UNITS.forEach(u=>{P.done[u.id]=P.done[u.id]&&P.done[u.id].every(Boolean)?P.done[u.id]:[3,3,3,3,3];u.v.forEach((_,i)=>learn(u.id+":"+i))})')
    st=pg.evaluate('stats()'); print(st); assert st['steps']>=n*5 and st['units']>=n
    # lộ trình nối dài: chạy trọn vài bài ở nhiều vòng và nhiều ngành
    pg.evaluate("P.done={};P.srs={};P.lv=P.flt='A2';P.tr='gt';UNITS.filter(u=>u.lv==='A2').forEach(u=>P.done[u.id]=[3,3,3,3,3]);save();render()"); shot('23-noi-dai')
    for tr,lv,nn in (('gt','A2',0),('gt','A2',1),('gt','B2',17),('it','B1',12)):
        pg.evaluate(f"P.tr='{tr}';P.flt='{lv}';for(const k in P.srs)P.srs[k][1]=day();for(const k in P.ps)P.ps[k][1]=day()"); gid=f"genUnit(trOf(),{nn})"
        for si in range(5):
            if si==1 and nn==1: pg.evaluate("P.miss.push({...make(PATID.pas,'gt'),b:0,d:day()})")
            pg.evaluate(f"window.__u={gid};startStep(__u,{si})")
            if nn==1 and si in (1,2): shot(f'24-chang-{si}')
            if pg.locator('.play .chat').count():
                for t in range(pg.evaluate('__u.d.t.length')):
                    pg.wait_for_function(f"[...document.querySelectorAll('.play .foot .opt')].some(o=>o.textContent===__u.d.t[{t}][2][0])"); pg.evaluate(f"[...document.querySelectorAll('.play .foot .opt')].find(o=>o.textContent===__u.d.t[{t}][2][0]).click()")
                pg.wait_for_selector('.play h1')
            else: solve(pg,120)
            if nn==0 and si==4: shot('25-bai-moi')
            pg.evaluate("document.querySelectorAll('.play').forEach(x=>x.remove());render()")
        assert pg.evaluate(f"isDone({gid}.id)"), (tr,nn)
    print('nối dài: đạt; từ đã học',pg.evaluate("Object.keys(P.srs).length"),'mẫu câu',pg.evaluate("Object.keys(P.ps).length"),flush=True)
    pg.evaluate("P.tr='gt';P.lv=P.flt='A1';UNITS.forEach(u=>{P.done[u.id]=[3,3,3,3,3];u.v.forEach((_,i)=>learn(u.id+':'+i))})")
    # tự nói với NPC
    pg.evaluate("window.__speech=UNITS[0].d.t[0][2][0];talk(UNITS[0],true)"); pg.wait_for_function("document.querySelectorAll('.play .npc').length===2"); shot('09-tu-noi'); pg.evaluate("void playing.leave()"); pg.click('.sheet .bad')
    # ảnh từng dạng bài
    for nm,js in dict(nghe="startStep(UNITS[4],2)",).items(): pg.evaluate(js); shot('10-'+nm); pg.evaluate("void playing.leave()"); pg.click('.sheet .bad')
    pg.evaluate("play([STEPS[1][2](UNITS[1]).find(x=>x.t==='order')],{title:'x',onEnd(){}})"); pg.evaluate("[...document.querySelectorAll('.pool .tile')].slice(0,2).forEach(t=>t.click())"); shot('11-xep-cau'); pg.evaluate("void playing.leave()"); pg.click('.sheet .bad')
    pg.evaluate("window.__speech='she work in a bank';play([{t:'speak',en:'She works in a bank.',vi:'Cô ấy làm ở ngân hàng.'}],{title:'x',onEnd(){}})"); pg.wait_for_selector('.foot.ok'); shot('12-noi'); assert 'âm cuối' in pg.inner_text('.play'); pg.evaluate("void playing.leave()"); pg.click('.sheet .bad')
    pg.evaluate("window.__speech='banana';play([{t:'speak',en:'She works in a bank.',vi:'x'}],{title:'x',onEnd(){}})"); pg.wait_for_function("document.querySelector('[data-t]')&&/Nghe lại mẫu/.test(document.querySelector('[data-t]').textContent)"); assert pg.locator('[data-r] .btn').count()==0; pg.wait_for_selector('.foot.ok',timeout=9000); assert '3 lần' in pg.inner_text('.foot'); print('đọc sai tự nghe lại 3 lần: đạt',flush=True); pg.evaluate("void playing.leave()"); pg.click('.sheet .bad')
    pg.evaluate("play([{t:'essay',w:UNITS[2].w}],{title:'x',onEnd(){}})"); pg.fill('textarea','I very like coffee and she go to work at eight'); pg.click('text=Kiểm tra'); shot('13-viet'); assert 'really like' in pg.inner_text('.play'); pg.evaluate("void playing.leave()"); pg.click('.sheet .bad')
    # ôn tập, trò chơi
    pg.evaluate("for(const k in P.srs)P.srs[k][1]=day();tab='rev';render()"); shot('14-on-tap'); pg.click('[data-go]'); solve(pg); assert pg.evaluate("quest('rev')")>=10; pg.evaluate("document.querySelectorAll('.play').forEach(x=>x.remove());tab='game';render()"); shot('15-choi')
    pg.evaluate("GAMES[0].run()"); pg.wait_for_timeout(2600); shot('16-bat-bong')
    for _ in range(3):
        pg.evaluate("[...document.querySelectorAll('.drop')].find(d=>VOCAB.some(v=>v.w[0]===d.textContent&&v.w[1]===document.querySelector('[data-q]').textContent)).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))")
    assert ' 3' in pg.inner_text('[data-s]'), pg.inner_text('[data-s]')
    pg.wait_for_selector('.play h1',timeout=60000); shot('17-het-game'); pg.evaluate("void playing.leave()")
    pg.evaluate("GAMES[1].run()"); 
    for _ in range(10): pg.locator('.play .opt').first.click(); pg.click('.play .foot .btn'); pg.wait_for_timeout(20)
    pg.wait_for_selector('.play h1'); pg.evaluate("void playing.leave()"); pg.evaluate("GAMES[3].run()")
    pg.evaluate("""async()=>{const c=[...document.querySelectorAll('.play .opt')],t=[];for(const x of c){if(x.classList.contains('y'))continue;x.click();const a=x.textContent;let done=false;for(const y of c){if(y===x||y.classList.contains('y'))continue;if(!x.classList.contains('sel')){x.click()}y.click();if(x.classList.contains('y')){done=true;break}await new Promise(r=>setTimeout(r,1200))}}}"""); pg.wait_for_selector('.play h1'); pg.evaluate("void playing.leave()"); pg.evaluate("GAMES[2].run()"); pg.click('[data-y]'); shot('18-60-giay'); pg.evaluate("void playing.leave()")
    pg.evaluate("tab='me';render()"); pg.evaluate('scrollTo(0,0)'); shot('20-ho-so',full_page=True)
    # nhà cún: mua, cho ăn, vuốt ve, ném bóng, tắm, dạy lệnh, mặc đồ, bày đồ
    pg.evaluate("P.xp=30000;P.spent=0;P.bone=50;P.pet.bag={chicken:1};P.pet.dogs.vang.f=20;save();tab='pet';render()"); pg.wait_for_selector('.dg'); shot('40-nha-cun'); w0=pg.evaluate('wallet()')
    pg.click('[data-shop]'); shot('40b-cua-hang'); pg.click('[data-k=slot]'); pg.click('.sheet [data-y]'); assert pg.evaluate('P.pet.slb===1&&slots()>=2'); pg.click('[data-k=boost]'); pg.click('.sheet [data-y]'); assert pg.evaluate('P.pet.bst')==5; w0=pg.evaluate('wallet()'); pg.click('[data-s=food]'); pg.click('[data-k=steak]'); assert pg.evaluate('P.pet.bag.steak===1&&wallet()')==w0-45; pg.click('[data-s=dog]'); shot('41-cua-hang-cun'); pg.click('[data-k=corgi]'); shot('41b-mua-cun'); pg.click('.sheet [data-y]'); assert pg.evaluate('!!P.pet.dogs.corgi'); pg.click('[data-s=wear]'); shot('42-trang-phuc'); pg.click('[data-k=nonla]'); pg.click('.sheet [data-y]'); assert pg.evaluate("Object.values(P.pet.dogs).some(d=>d.w.h==='nonla')")
    pg.click('[data-s=deco]'); shot('43-do-trang-tri'); pg.click('[data-k=kennel]'); pg.click('.sheet [data-y]'); pg.click('[data-s=home]'); shot('44-nha-cua'); pg.click('[data-k="a:gym"]'); pg.click('.sheet [data-y]'); assert pg.evaluate("P.pet.area.length===3&&!!P.pet.deco.kennel"); pg.click('.shopv .ib'); pg.wait_for_timeout(300)
    # chạm vào cún: lại gần, mở vòng lựa chọn, cho ăn, vuốt ve, tắm, chải lông, ném bóng, ru ngủ
    R=lambda: pg.wait_for_selector('.ring_ button',timeout=9000)
    def rub(sel):
        q=pg.locator('.dg.me_ .pup').bounding_box(); x,y=q['x']+q['width']/2,q['y']+q['height']/2; pg.mouse.move(x,y); pg.mouse.down(); [pg.mouse.move(x+(45 if i%2 else -45),y+i%4*10) for i in range(26)]; pg.mouse.up()
    pg.evaluate("HS.where={vang:0,corgi:1};HS.room=0;render()"); pg.wait_for_selector('.dg[data-id=vang]'); pg.evaluate("document.querySelector('.dg[data-id=vang]').click()"); R(); pg.wait_for_timeout(900); shot('45-vong-lua-chon'); assert pg.locator('.ring_ button').count()==9
    f0=pg.evaluate("dogOf('vang').f"); pg.click('.ring_ [data-a=feed]'); shot('46-khay-an'); pg.click('[data-f=chicken]'); pg.wait_for_timeout(1700); assert pg.evaluate("dogOf('vang').f")>f0+30; pg.click('.care [data-x]'); R()
    pg.evaluate("P.pet.dogs.vang.c=10;P.pet.dogs.vang.j=20"); pg.click('.ring_ [data-a=bath]'); pg.wait_for_selector('.tub'); rub(0); shot('46b-tam'); pg.wait_for_function("dogOf('vang').c>95"); R(); pg.click('.ring_ [data-a=pet]'); j0=pg.evaluate("dogOf('vang').j"); rub(0); assert pg.evaluate("dogOf('vang').j")>j0+15; R()
    pg.click('.ring_ [data-a=brush]'); rub(0); R(); pg.click('.ring_ [data-a=sleep]'); pg.wait_for_timeout(500); shot('46c-ru-ngu'); R(); j0=pg.evaluate("P.pet.dogs.vang.j=30"); pg.click('.ring_ [data-a=play]'); sb=pg.locator('.scene').bounding_box(); pg.mouse.click(sb['x']+60,sb['y']+sb['height']*.72); pg.wait_for_function("dogOf('vang').j>40",timeout=14000); pg.click('.care [data-bk]'); R()
    pg.click('.ring_ [data-a=train]'); shot('47-day-lenh'); pg.evaluate("{const t=TRICK.find(t=>document.querySelector('.sheet h2').textContent.includes(t[2]));[...document.querySelectorAll('.sheet .opt')].find(o=>o.textContent===t[1]).click()}"); pg.wait_for_function("P.pet.dogs.vang.tr.length===1"); pg.wait_for_timeout(1500)
    pg.click('.ring_ [data-a=info]'); shot('47b-ho-so-cun'); pg.click('.sheet [data-c]'); pg.evaluate("blur_()"); pg.click('.arw.r'); pg.wait_for_function("HS.room===1&&!HS.mv"); assert pg.locator('.dg').count()>=1; shot('47c-phong-cafe'); pg.click('.rooms [data-r="0"]'); pg.wait_for_function("HS.room===0&&!HS.mv")
    # yêu thích và chúc phúc
    r=pg.evaluate("""()=>{const G=P.pet;G.slb=1;G.fav=['vang'];for(const k in G.dogs){G.dogs[k].b=0;G.dogs[k].f=90;G.dogs[k].t=Date.now()}const a=[bless('xp'),bless('life')];G.fav=['vang','corgi'];const b=bless('life');G.dogs.corgi.b=6*19*19;const c=[bless('life'),share('corgi')];G.fav=['vang'];const d=share('corgi');return [a,b,c,d]}"""); assert abs(r[0][0]-10)<.01 and abs(r[0][1]-.1)<.01 and abs(r[1]-1)<.01 and abs(r[2][0]-2.9)<.01 and abs(r[3]-.5)<.01,r
    pg.click('[data-bl]'); shot('47d-chuc-phuc'); pg.click('.sheet .avs [data-f=corgi]'); assert pg.evaluate("P.pet.fav.join()")=='vang,corgi'; pg.click('.sheet [data-c]')
    pg.evaluate("P.pet.deco.kennel=[320,440];render()"); pg.click('[data-ed]'); a=pg.evaluate("P.pet.deco.kennel.slice()"); bx=pg.locator('.it[data-k=kennel]').bounding_box(); pg.mouse.move(bx['x']+bx['width']/2,bx['y']+bx['height']*.6); pg.mouse.down(); pg.mouse.move(bx['x']+bx['width']/2+40,bx['y']+bx['height']*.6+15,steps=5); shot('48-sap-xep'); pg.mouse.up(); assert pg.evaluate("P.pet.deco.kennel.slice()")!=a; pg.click('[data-r=kennel]'); assert pg.evaluate("!P.pet.deco.kennel&&P.pet.own.includes('kennel')"); pg.click('[data-ed]'); print('nhà cún: đạt',flush=True)
    # 4 trò mới
    pg.evaluate("GAMES[4].run()"); pg.wait_for_selector('.play .opt',timeout=6000)
    for _ in range(60):
        if pg.locator('.play h1').count(): break
        pg.evaluate("{const q=document.querySelector('.play [data-q]').textContent,V=VOCAB,o=[...document.querySelectorAll('.play .opt')];if(o.length&&!o.some(x=>/ y| n/.test(x.className))){const h=o.find(b=>V.some(v=>(v.w[1]===q&&v.w[0]===b.textContent)||(v.w[0]===q&&v.w[1]===b.textContent)));if(h)h.click()}}"); pg.wait_for_timeout(330)
        if _==4: shot('50-dua-cun')
    pg.wait_for_selector('.play h1'); pg.evaluate("void playing.leave();GAMES[5].run()"); pg.wait_for_timeout(900); shot('51-nhay-rao'); pg.wait_for_selector('.play h1',timeout=60000)
    pg.evaluate("void playing.leave();GAMES[6].run()")
    for _ in range(5):
        pg.evaluate("{const q=document.querySelector('.play [data-q]').textContent,n=document.querySelectorAll('.wd_ span').length,w=gamePool().find(v=>v.w[1]===q&&v.w[0].length===n&&/^[a-z]+$/.test(v.w[0])).w[0];for(const c of new Set(w))document.querySelector(`.keys [data-c=${c}]`).click()}"); pg.wait_for_timeout(350); shot('52-dao-kho-bau') if _==0 else None; pg.wait_for_timeout(1750)
    pg.wait_for_selector('.play h1'); t_=pg.inner_text('.play'); assert '5' in t_ and 'kho báu' in t_ and pg.locator('.rk').count()==1, t_; pg.evaluate("void playing.leave();GAMES[7].run()"); shot('53-xep-chu')
    pg.evaluate("{const m=document.querySelector('.play .big.c').textContent,n=document.querySelectorAll('.wd_ span').length,w=gamePool().find(v=>v.w[1]===m&&v.w[0].length===n).w[0];for(const c of w)[...document.querySelectorAll('.lt:not(.gone)')].find(t=>t.textContent===c).click()}"); assert pg.inner_text('.play [data-s]')=='1'; pg.evaluate("void playing.leave()"); print('4 trò mới: đạt',flush=True)
    # điểm danh, khóa bài, trò mới, nút bấm hiện sau
    r=pg.evaluate("""()=>{P.ck={d:day()-1,n:6};P.xp=5000;P.spent=0;const b=P.bone;tab='home';render();checkin();document.querySelector('.sheet [data-g]').click();return [P.xp-5000,P.bone-b,ckNow().can,ckNow().n]}"""); assert r[0]==100 and r[1]==10 and r[2] is False and r[3]==7,r; shot('60-diem-danh'); pg.evaluate("document.querySelector('.sheet [data-c]').click()")
    assert pg.evaluate("(()=>{P.ck={d:day()-3,n:4};const c=ckNow();return c.can&&c.n===0})()")
    r=pg.evaluate("""()=>{const D=P.done;P.done={'a1-1':[3,0,0,0,0]};P.unl={};const R=road(trOf(),6),u=R.next[0],w=R.next[2],o=[unitOpen(u,R),unitOpen(w,R),stepOpen(u,3,R)];const x=wallet();P.unl[w.id]=1;o.push(unitOpen(w,R));P.unl={};render();return [o,document.querySelectorAll('.unit.lk').length,(P.done=D,1)]}"""); assert r[0]==[True,False,False,True] and r[1]>0,r; shot('61-khoa')
    assert pg.evaluate("Object.keys(RANK).length===GAMES.length&&GAMES.every(g=>RANK[g.id].length===4)")
    for i,nm in ((8,'bong-bong'),(9,'chui-ho'),(10,'doan-tau'),(11,'trum')): pg.evaluate(f"void(playing&&playing.leave());GAMES[{i}].run()"); pg.wait_for_timeout(1900); shot(f'{62+i-8}-{nm}'); pg.evaluate("void playing.leave()")
    pg.evaluate("window.PP_FAST=0;gameEnd('mem',16,'điểm',()=>{})"); pg.wait_for_timeout(1900); assert pg.locator('.endv .foot .btn').count()==0,'nút hiện quá sớm'; pg.wait_for_selector('.endv .foot .btn',timeout=9000); pg.wait_for_timeout(900); shot('66-tong-ket'); assert pg.inner_text('.rk')=='S'; pg.evaluate("window.PP_FAST=1;void playing.leave()"); print('điểm danh, khóa bài, trò mới, tổng kết: đạt',flush=True)
    # cài đặt
    pg.evaluate("settings(0,'')"); pg.wait_for_timeout(100); shot('54-cai-dat'); assert pg.locator('.grp_[open]').count()==0 and pg.locator('.grp_').count()==5; pg.click('[data-gr=Learning]>summary'); pg.click('[data-g=lv][data-v=B1]'); assert pg.evaluate("P.lv")=='B1' and pg.locator('[data-gr=Learning][open]').count()==1; pg.evaluate("document.querySelector('[data-r=mus]').value=0;document.querySelector('[data-r=mus]').dispatchEvent(new Event('input'))"); assert pg.evaluate('P.set.mus')==0; pg.click('[data-gr=Account]>summary'); pg.wait_for_timeout(120); assert pg.locator('.grp_[open]').count()==1; pg.click('[data-a=user]'); pg.fill('.sheet [name=n]','lan_moi'); pg.fill('.sheet [name=p]','puppy123'); pg.click('.sheet form .btn >> nth=0'); pg.wait_for_function("U==='lan_moi'"); pg.wait_for_selector('.sheet',state='detached'); pg.click('.setv [data-x]'); r=pg.evaluate("(()=>{const S=P.pet,o=[S.slb,P.best,P.done];S.slb=0;P.best=0;P.done={};const a=slots();P.best=7;const b=slots();S.slb=9;const c=slots();[S.slb,P.best,P.done]=o;return [a,b,c]})()"); assert r[1]==r[0]+1 and r[2]==5,r
    pg.evaluate("upd={name:'9.9.9',notes:['Thử thông báo'],pwa:1};tab='home';render()"); assert '9.9.9' in pg.inner_text('[data-up]'); shot('67-bao-ban-moi'); pg.wait_for_selector('[data-upd]'); pg.evaluate("upd=null;document.querySelectorAll('.veil').forEach(x=>x.remove());render()"); print('cài đặt, ô yêu thích, báo bản mới: đạt',flush=True)
    # sao lưu, khôi phục, đăng nhập lại
    bk=pg.evaluate('pack()'); pg.evaluate("tab='me';render()"); pg.click('[data-a=bk]'); pg.fill('textarea',bk); pg.click('[data-in]'); pg.click('.sheet .bad'); pg.wait_for_selector('.v-home'); assert pg.evaluate('stats().units')>=n; pg.evaluate("tab='me';render()")
    pg.evaluate("settings(0,'Account')"); pg.click('.setv [data-a=out]'); pg.fill('[name=p]','saimatkhau'); pg.click('form .btn'); pg.wait_for_function("document.querySelector('.err').textContent.includes('chưa đúng')")
    pg.click('[data-go=re]'); pg.fill('[name=c]',code); pg.fill('[name=p]','moimoi99'); pg.click('form .btn'); pg.wait_for_selector('.tabs'); pg.reload(); pg.wait_for_selector('.tabs'); assert pg.evaluate('stats().units')>=n ; pg.wait_for_timeout(300); r_=pg.evaluate('__back()'); assert (r_ or pg.evaluate('__back()'))=='exit'
    pg.evaluate("P.theme='dark';P.done={};P.pet.dogs.vang.w={h:'cap'};tab='home';render()"); shot('21-toi'); pg.set_viewport_size(dict(width=320,height=640)); pg.evaluate("P.theme='light';P.tr='it';render()"); shot('22-man-nho')
    ov=pg.evaluate("document.documentElement.scrollWidth>innerWidth"); assert not ov,'tràn ngang'
    b.close()
print('lỗi JS:',errs or 'không'); sys.exit(1 if errs else 0)
