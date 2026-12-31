"""Chụp các màn chính ở nhiều cỡ máy và báo chỗ tràn/khuất: python3 scripts/sizes.py [thư mục]"""
import sys, os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O=sys.argv[1] if len(sys.argv)>1 else '/tmp/sizes'; os.makedirs(O,exist_ok=True)
STUB="window.PP_FAST=1;window.PuppyNative={call(s){const m=JSON.parse(s);setTimeout(()=>{if(m.c==='caps')__native({ev:'caps',tts:true,stt:true,os:'android',shell:2})},1)}};"
S=dict(se=(320,568),nho=(360,640),ip=(393,852),max=(440,956),ngang=(852,393),ipad=(820,1180),ipadng=(1180,820))
V={'home':"tab='home';render()",'me':"tab='me';render()",'pet':"P.pet.dogs.shiba=newDog('Shiba');P.pet.dogs.husky=newDog('Husky');P.pet.own=Object.keys(DECO);P.pet.deco={bowl:[150,440],kennel:[250,400],ball:[330,470],plant:[400,390],sofa:[900,400],lamp:[790,390],table:[1090,440],neon:[1010,130],counter:[1130,400],lights:[800,90]};tab='pet';render()",'shop':"shopView('dog')",'shopd':"shopView('deco')",'set':"settings()",'race':"GAMES[4].run()",'jump':"GAMES[5].run()",'dig':"GAMES[6].run()",'spell':"GAMES[7].run()",
 'rev':"tab='rev';render()",'hub':"examHub()",'fam':"document.querySelectorAll('.veil').forEach(x=>x.remove());examFam('ielts')",'extra':"document.querySelectorAll('.veil').forEach(x=>x.remove());tab='extra';render()",'gmenu':"tab='game';render()",'caidat':"settings(0,'Voices')",'king':"document.querySelectorAll('.setv').forEach(x=>x.remove());GAMES[11].run()",'thi':"document.querySelectorAll('.veil').forEach(x=>x.remove());Exam.start('toeic')",'nhiemvu':"Saga.play(4)",'truyen':"Saga.run(5)",'thinoi':"Exam.start('sw')",'dien':"KV.del(Exam.key());play([drillEx('cloze','B1')],{title:'x',onEnd(){}})",
 'card':"play([{t:'card',w:BANK[3].w[0]}],{title:'x',onEnd(){}})",
 'mcq':"play([{t:'mcq',kick:'Nghe bài “Thông báo sân bay”, chưa xem chữ',big:1,say:'x',q:'Which gate should passengers go to?',opts:['They thought it was impossible because he was busy','They wanted to join him','They were jealous']}],{title:'x',onEnd(){}})",
 'read':"play([{t:'mcq',kick:'Đọc bài',pass:UNITS[12].r.x,q:UNITS[12].r.q[2][0],opts:UNITS[12].r.q[2][1]}],{title:'x',onEnd(){}})",
 'order':"play([{t:'order',en:'My brother used to order food online',vi:'Trước đây em trai tôi từng đặt đồ ăn trên mạng.'}],{title:'x',onEnd(){}})",
 'speak':"play([{t:'speak',en:'We have already sent the correct form to customs.',vi:'Chúng tôi đã gửi đúng mẫu cho hải quan.'}],{title:'x',onEnd(){}})",
 'talk':"talk(UNITS[12],false)",'talk2':"talk(UNITS[12],true)",'match':"play([{t:'match',pairs:BANK[30].w.slice(0,4)}],{title:'x',onEnd(){}})",'ball':"GAMES[0].run()",'mem':"GAMES[3].run()",'pop':"GAMES[8].run()",'hole':"GAMES[9].run()",'train':"GAMES[10].run()",'boss':"GAMES[11].run()",'ck':"tab='home';render();checkin()",'end':"endScreen({h:'Xuất sắc!',sub:'Nấu nướng: từ vựng',st:3,xp:29,bone:12,rw:[['🔥','Chuỗi 3 ngày'],['🐾','Huy hiệu mới: Bước chân đầu tiên']],next:['Tiếp: Ngữ pháp',()=>{}]})"}
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
    for n,(w,h) in S.items():
        cx=b.new_context(viewport=dict(width=w,height=h)); cx.add_init_script(STUB); cx.route('https://**',lambda r:r.abort()); pg=cx.new_page(); pg.goto('file://'+R+'/www/index.html')
        pg.evaluate("open_('t');P.lv=P.flt='A1';P.bone=90;P.xp=9;P.ck={d:day()-1,n:3};save();start()")
        for v,js in V.items():
            pg.evaluate("document.querySelectorAll('.play').forEach(x=>x.remove());playing=null"); pg.evaluate('()=>{'+js+'}'); pg.wait_for_timeout(2400 if v=='race' else 900 if v in('ball','jump','pet','hole') else 420); pg.screenshot(path=f'{O}/{n}-{v}.png')
            r=pg.evaluate("""()=>{const o=[],root=document.querySelector('.play')||document.querySelector('#app');if(document.documentElement.scrollWidth>innerWidth+1)o.push('tràn ngang');
              for(const e of root.querySelectorAll('button,h1,h2,h3,p,input')){const r=e.getBoundingClientRect();if(!r.width||e.closest('.chips,.avs,.rooms,.mc,.gbg,.sky,.world,.track,.run,.dig,.fd,.sky,.holes,.rail,.ring'))continue;if(r.right>innerWidth+1||r.left<-1)o.push('lệch: '+e.textContent.slice(0,24));if(e.tagName==='BUTTON'&&r.height<40&&!e.classList.contains('bub'))o.push('nút thấp '+Math.round(r.height)+': '+e.textContent.slice(0,20));if(e.scrollWidth>e.clientWidth+2&&e.tagName!=='INPUT')o.push('chữ tràn: '+e.textContent.slice(0,24))}
              const st=root.querySelector('.stage'),f=root.querySelector('.foot');if(st&&f&&st.clientHeight<innerHeight*.34&&!root.querySelector('.track,.run,.dig,.ring,.rail'))o.push('vùng bài chỉ còn '+st.clientHeight+'px');return [...new Set(o)]}""")
            if r: bad.append((n,v,r[:4]))
        cx.close()
    b.close()
for x in bad: print(*x)
print('chỗ cần sửa:',len(bad))
