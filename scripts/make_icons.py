"""Vẽ biểu tượng app từ hình cún trong lesson.js. Cần playwright và Chrome."""
import os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None); pg=b.new_page(viewport=dict(width=1024,height=1024))
    pg.goto('file://'+R+'/www/index.html'); svg=pg.evaluate("""()=>{const e=el(puppy('yay','',1));for(let i=0;i<5;i++)e.firstElementChild.remove();
      e.setAttribute('viewBox','14 28 172 132');e.insertBefore(el('<svg xmlns="http://www.w3.org/2000/svg"><path d="M72 112h56v20q-28 12-56 0z" fill="#f0b266"/></svg>').firstElementChild,e.firstElementChild);return e.outerHTML}""")
    # chỉ lấy phần đầu và vòng cổ
    def draw(size,path,bg,scale):
        w=int(size*scale); pg.set_viewport_size(dict(width=size,height=size))
        pg.set_content(f"<style>:root{{--fur:#f0b266;--fur2:#c9813a;--cream:#fff3e0}}*{{animation:none!important}}body{{margin:0;width:{size}px;height:{size}px;display:grid;place-items:center;background:{bg};overflow:hidden}}svg{{width:{w}px;height:{int(w*.767)}px}}</style>{svg}")
        pg.screenshot(path=path,omit_background=bg=='transparent')
    for d,s in dict(mdpi=48,hdpi=72,xhdpi=96,xxhdpi=144,xxxhdpi=192).items():
        o=f'{R}/android/res/mipmap-{d}'; os.makedirs(o,exist_ok=True); draw(s,o+'/ic_launcher.png','#2456e6',.86); draw(int(s*2.25),o+'/ic_fg.png','transparent',.58)
    o=R+'/ios/Assets.xcassets/AppIcon.appiconset'; os.makedirs(o,exist_ok=True); draw(1024,o+'/icon.png','#2456e6',.84); b.close()
