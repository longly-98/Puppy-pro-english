"""Trò chuyện: có mở đầu, người kia nói trước, luôn có câu để chọn với mọi giống cún; lỗi bất ngờ không để màn hình trống."""
import os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O='/tmp/shots/'; er=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None); g=b.new_page(viewport=dict(width=390,height=844)); g.set_default_timeout(9000); g.route('https://**',lambda r:r.abort()); g.on('pageerror',lambda e:er.append(str(e))); g.goto('file://'+R+'/www/index.html'); g.evaluate("open_('t');P.lv=P.flt='A2';P.ck={d:day(),n:1};P.set.mus=0;save();start()"); g.wait_for_timeout(300)
    OPT="document.querySelectorAll('.play .foot .opt').length>=2"
    for k,x in enumerate(g.evaluate('Object.keys(BREED)')):
        g.evaluate("id=>{const S=P.pet;const o=S.dogs[S.act];S.dogs[id]={...o,...(S.dogs[id]||{}),f:100,t:Date.now(),lv:20,xp:1e6};S.act=id;S.fav=[id];save()}",x)
        h=g.evaluate("blessN('heart')"); g.evaluate("talk(UNITS[8])"); g.wait_for_selector('.tk0'); assert g.locator('.play .foot .btn').count()==1 and g.inner_text('.play .foot')=='Bắt đầu trò chuyện'
        if x=='sao': shot=g.screenshot(path=O+'E1-mo-dau.png')
        g.click('.play .foot .btn'); g.wait_for_function(OPT); assert g.locator('.npc .bub').count()==1 and g.inner_text('.play [data-m]').count('❤')==5+h,(x,h)
        if x=='sao': g.wait_for_timeout(400); g.screenshot(path=O+'E2-luot-1.png')
        g.evaluate("t=>[...document.querySelectorAll('.play .foot .opt')].find(o=>o.textContent===t).click()",g.evaluate("UNITS[8].d.t[0][3][0][0]")); g.wait_for_function("document.querySelectorAll('.bub.x').length===1&&"+OPT); assert g.inner_text('.play [data-m]').count('❤')==4+h
        for i in range(g.evaluate("UNITS[8].d.t.length")):
            g.wait_for_function(f"[...document.querySelectorAll('.play .foot .opt')].some(o=>o.textContent===UNITS[8].d.t[{i}][2][0])"); g.evaluate(f"[...document.querySelectorAll('.play .foot .opt')].find(o=>o.textContent===UNITS[8].d.t[{i}][2][0]).click()"); g.wait_for_timeout(360); g.evaluate("[...document.querySelectorAll('.play .foot .btn')].find(b=>b.textContent==='Tiếp')?.click()")
            if k: break
        if not k: g.wait_for_selector('.endv')
        g.evaluate("document.querySelectorAll('.play,.veil').forEach(x=>x.remove());playing=null;Voice.stop()"); print(x,'+%d tim'%h if h else '',end=', ',flush=True)
    for x in g.evaluate('Object.keys(BREED)'):
        g.evaluate("id=>{P.pet.act=id;save()}",x)
        # mọi trò và đấu trùm cũng mở được với giống cún này
        g.evaluate("window.PP_FAST=1"); n=g.evaluate("GAMES.length")
        for i in range(n): g.evaluate(f"GAMES[{i}].run()"); g.evaluate("document.querySelectorAll('.play,.cov').forEach(x=>x.remove());playing=null")
        g.evaluate("Boss.fight(Boss.set());document.querySelectorAll('.play').forEach(x=>x.remove());playing=null;window.PP_FAST=0")
    print('\nmọi giống cún: đạt'); g.reload(); g.evaluate("open_('t');P.lv=P.flt='A2';P.ck={d:day(),n:1};P.set.mus=0;save();start()"); g.wait_for_timeout(300); g.evaluate("document.querySelectorAll('.play,.cov,.veil').forEach(x=>x.remove());talk(UNITS[8])"); g.click('[data-h]'); g.click('.play .foot .btn'); g.wait_for_selector('.play .foot input'); print('tự nói từ đầu: đạt')
    for w,h in ((320,568),(844,390)): g.evaluate("document.querySelectorAll('.play').forEach(x=>x.remove())"); g.set_viewport_size(dict(width=w,height=h)); g.evaluate("talk(UNITS[8])"); g.wait_for_timeout(200); g.screenshot(path=O+f'E3-{w}.png'); assert g.evaluate("(()=>{const r=document.querySelector('.play .foot .btn').getBoundingClientRect();return r.bottom<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth})()")
    e0=[x for x in er if 'GAMES' not in x]; assert not e0,e0[:4]
    g.reload(); g.evaluate("open_('t');P.lv=P.flt='A2';P.ck={d:day(),n:1};P.set.mus=0;save();start()"); g.wait_for_timeout(300);  # bỏ các bộ đếm còn sót của trò chơi
    g.evaluate("document.querySelectorAll('.play').forEach(x=>x.remove());document.querySelector('#app').append(el('<div class=\"play\"></div>'));setTimeout(()=>{null.x},0)"); g.wait_for_selector('.sheet h2'); assert 'gặp lỗi' in g.inner_text('.sheet'); g.wait_for_timeout(500); g.click('.sheet .btn'); assert g.locator('.play').count()==0; print('lưới an toàn: đạt'); b.close()
