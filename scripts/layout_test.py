"""Mọi dạng câu, bốn cỡ màn hình: không khoảng trống lớn, không chồng, không tràn ngang."""
import os,sys
from playwright.sync_api import sync_playwright
Q={'vi':"wordEx.vi(VOCAB[40].w)",'hear':"wordEx.hear(VOCAB[50].w)",'gaptype':"wordEx.gap(UNITS[3].v[1])",'gap':"sx.gap(sent('hab','gt'))",'order':"sx.order(sent('hab','gt'))",'tr':"sx.tr(sent('hab','gt'))",'dic':"sx.dic(sent('hab','gt'))",'speak':"sx.say(sent('hab','gt'))",'mean':"sx.mean(sent('hab','gt'),'A2')",'reply':"replyEx('A2',false)",'replyh':"replyEx('A2',true)",'match':"{t:'match',pairs:UNITS[3].v.slice(0,4)}",'card':"{t:'card',w:UNITS[3].v[1]}",'info':"{t:'info',h:UNITS[3].g[0],li:UNITS[3].g[1]}",**{k:f"drillEx('{k}','A2')" for k in 'ears1 ears2 duo read4 tfng cloze mcq4 err xform seq sort stress odd hfill talkf essay'.split()}}
sizes=[(390,844),(320,568),(844,390),(820,1180)]; bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(); g.set_default_timeout(8000); g.route('https://**',lambda r:r.abort()); g.on('pageerror',lambda e:print('LỖI',e)); g.goto('file://'+os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/www/index.html'); g.evaluate("window.PP_FAST=1;open_('t');P.lv=P.flt='A2';P.set.mus=0;P.ck={d:day(),n:1};save();start()")
    for w,h in sizes:
        g.set_viewport_size(dict(width=w,height=h))
        for k,q in Q.items():
            g.evaluate(f"document.querySelectorAll('.play').forEach(x=>x.remove());playing=null;play([{q}],{{title:'x',onEnd(){{}}}})"); g.wait_for_timeout(330)
            r=g.evaluate("""()=>{const s=document.querySelector('.play .stage'),d=s.firstElementChild,S=s.getBoundingClientRect(),o=[];const K=[...d.children].filter(x=>x.offsetHeight&&getComputedStyle(x).position!=='absolute').map(x=>[x.className||x.tagName,x.getBoundingClientRect()]);let mx=0,at='';for(let i=1;i<K.length;i++){const v=K[i][1].top-K[i-1][1].bottom;if(v>mx){mx=v;at=K[i-1][0]+' → '+K[i][0]}if(v<-1)o.push('chồng '+K[i-1][0]+'/'+K[i][0])}if(mx>30)o.push('khoảng trống '+Math.round(mx)+' '+at);for(const e of d.querySelectorAll('*')){const r=e.getBoundingClientRect();if(r.width&&(r.right>S.right+1||r.left<S.left-1)&&!e.closest('svg'))o.push('tràn ngang '+(e.className||e.tagName));}const c=getComputedStyle(d);return [[...new Set(o)].slice(0,4),c.alignContent,Math.round(K[0][1].top-S.top)]}""")
            if r[0]: bad.append((w,k,r)); print(w,k,r)
            if (w,h)==(390,844) or (w==844 and k in('vi','cloze','order','hear')): g.screenshot(path=f'/tmp/shots/g_{w}_{k}.png')
    b.close(); assert not bad; print("bố cục mọi dạng câu: đạt")
