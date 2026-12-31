#!/usr/bin/env python3
"""Phối và thu nhạc nền vào www/music/*.m4a.
Cần: apt install fluidsynth fluid-soundfont-gm ffmpeg ; pip install mido
Bản kinh điển (Pachelbel, Beethoven, Joplin, Satie, Mozart) đã hết bản quyền; các bản còn lại viết riêng cho app.
Âm sắc: FluidR3 GM, giấy phép MIT."""
import mido, os, random, re, subprocess, sys
OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'www/music'); os.makedirs(OUT,exist_ok=True); TPB=480
PC=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def nn(s): m=re.match(r'([A-G])([#b]?)(-?\d)$',s); return PC[m[1]]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
Q={'':[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'maj7':[0,4,7,11],'m7':[0,3,7,10],'9':[0,4,7,10,14],'maj9':[0,4,7,11,14],'m9':[0,3,7,10,14],'6':[0,4,7,9],'sus4':[0,5,7],'dim':[0,3,6],'m7b5':[0,3,6,10],'add9':[0,4,7,14],'13':[0,4,10,14,21]}
def ch(s): m=re.match(r'([A-G][#b]?)(.*)$',s); r=PC[m[1][0]]+(m[1][1:]=='#')-(m[1][1:]=='b'); return r%12,Q[m[2]]
def voice(c,lo=55):
    r,q=ch(c); return sorted({lo+((r+i-lo)%12) for i in q})
class Song:
    def __init__(s,name,bpm,swing=0,seed=1): s.n=name; s.bpm=bpm; s.sw=swing; s.ev=[]; s.pg={}; s.R=random.Random(seed); s.end=0
    def inst(s,ch_,prog,vol=100,pan=64,rev=40): s.pg[ch_]=(prog,vol,pan,rev)
    def note(s,c,n,t,d,v=80,hum=.006):
        f=t%1
        if s.sw and abs(f-.5)<.01: t+=s.sw
        if s.sw and abs(f-.25)<.01 or s.sw and abs(f-.75)<.01: t+=s.sw*.5
        t=max(0,t+s.R.uniform(-hum,hum)*s.bpm/60); v=max(1,min(127,int(v+s.R.uniform(-7,7)))); s.ev.append((t,1,c,n,v)); s.ev.append((t+max(.06,d*.96),0,c,n,0)); s.end=max(s.end,t+d)
    def mel(s,c,txt,t,v=88,oc=0,leg=1):
        for w in txt.split():
            n,d=w.split(':'); d=float(d)
            if n!='r':
                for k in n.split('+'): s.note(c,nn(k)+12*oc,t,d*leg,v+(5 if t%1==0 else 0))
            t+=d
        return t
    def save(s):
        m=mido.MidiFile(ticks_per_beat=TPB); T=mido.MidiTrack(); m.tracks.append(T); T.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm)))
        for c,(p,v,pan,r) in s.pg.items():
            if c!=9: T.append(mido.Message('program_change',channel=c,program=p))
            elif p: T.append(mido.Message('program_change',channel=9,program=p))
            for cc,x in((7,v),(10,pan),(91,r),(93,14)): T.append(mido.Message('control_change',channel=c,control=cc,value=x))
        last=0
        for t,on,c,n,v in sorted(s.ev,key=lambda e:(e[0],e[1])):
            k=int(t*TPB); T.append(mido.Message('note_on' if on else 'note_off',channel=c,note=n,velocity=v,time=k-last)); last=k
        f=f'/tmp/mus/{s.n}'; m.save(f+'.mid'); sec=s.end*60/s.bpm
        subprocess.run(['fluidsynth','-ni','-q','-g','.55','-r','44100','-o','synth.reverb.room-size=0.55','-o','synth.reverb.level=0.5','-F',f+'.wav','/usr/share/sounds/sf2/FluidR3_GM.sf2',f+'.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f+'.wav','-t',f'{sec+1.6:.2f}','-af',f'highpass=f=35,acompressor=threshold=-18dB:ratio=2.2:attack=15:release=200,loudnorm=I=-17:TP=-1.5:LRA=9,afade=t=in:d=0.05,afade=t=out:st={sec-.4:.2f}:d=2','-ar','32000','-ac','2','-c:a','aac','-b:a','60k','-movflags','+faststart',f'{OUT}/{s.n}.m4a'],check=True)
        print(s.n,round(sec),'giây',os.path.getsize(f'{OUT}/{s.n}.m4a')//1024,'KB')
# --- phần đệm ---
def bass(s,c,cs,t,L,st='pop'):
    for i,x in enumerate(cs):
        r,q=ch(x); b=36+r if r>=4 else 48+r; b-=0; T=t+i*L; f=b+7 if 6 not in q else b+6
        P={'pop':[(0,1.4,b,92),(1.5,.5,b,70),(2,1.4,f,80),(3.5,.5,b,66)],'walk':[(0,1,b,90),(1,1,b+q[1],78),(2,1,f,84),(3,1,b+q[1],74)],'bossa':[(0,1.5,b,92),(1.5,.5,f,70),(2,1.5,f,84),(3.5,.5,b,68)],'long':[(0,L*.98,b,80)],'lofi':[(0,1.7,b,94),(2.5,.5,b,68),(3,.9,f,74)],'funk':[(0,.5,b,104),(.75,.25,b,74),(1.5,.4,b+12,84),(2,.5,b,92),(2.75,.25,f,78),(3.25,.3,b+10 if 10 in q else f,72),(3.5,.4,b+12,80)],'oct':[(j*.5,.4,b+(12 if j%2 else 0),92-(j%2)*16) for j in range(8)],'half':[(0,.9,b,94),(1,.9,f,78)],'waltz':[(0,2.8,b,78)]}[st]
        for o,d,n,v in P:
            if o<L: s.note(c,n,T+o,min(d,L-o),v)
def comp(s,c,cs,t,L,st,v=62,lo=55):
    for i,x in enumerate(cs):
        V=voice(x,lo); T=t+i*L
        if st=='pad':
            for n in V: s.note(c,n,T,L*1.02,v)
        elif st=='ep':
            for o,d,k in((0,1.4,0),(1.5,.4,-14),(2.5,1.3,-6)):
                if o<L:
                    for j,n in enumerate(V): s.note(c,n,T+o+j*.012,min(d,L-o),v+k)
        elif st=='strum':
            for o,k,up in((0,8,0),(1,0,0),(1.5,-12,1),(2.5,-8,1),(3,2,0),(3.5,-12,1)):
                if o<L:
                    for j,n in enumerate(V[::-1] if up else V): s.note(c,n,T+o+j*.018,.42,v+k)
        elif st=='bossa':
            for o,d in((0,.4),(1,.4),(1.5,.7),(2.5,.4),(3,.8)):
                if o<L:
                    for n in V: s.note(c,n,T+o,d,v+(6 if o==1.5 else 0))
        elif st=='arp':
            W=V+[V[0]+12,V[1]+12]; P=[0,2,3 if len(V)>3 else 2,len(V),len(V)+1,len(V),2,1]
            for j in range(int(L*2)): s.note(c,W[P[j%8]%len(W)],T+j*.5,.9,v+(8 if j%4==0 else 0))
        elif st=='off':
            for j in range(int(L)):
                for n in V: s.note(c,n,T+j+.5,.32,v)
        elif st=='stab':
            for o in(.5,1.25,2.5,3.25):
                for n in V: s.note(c,n,T+o,.18,v)
        elif st=='waltz':
            for o in(1,2):
                for n in V: s.note(c,n,T+o,.8,v-(o-1)*6)
def drums(s,t,bars,st,fill=True):
    K,S,R,H,O,C,SH,CL,TB,CB=36,38,37,42,46,49,70,39,54,56
    P={'lofi':[(K,0,92),(K,2.5,70),(R,1,78),(R,3,82)]+[(H,i*.5,46 if i%2 else 58) for i in range(8)],
       'pop':[(K,0,98),(K,1.5,70),(K,2,90),(S,1,84),(S,3,88)]+[(H,i*.5,48 if i%2 else 64) for i in range(8)],
       'soft':[(K,0,76),(K,2,66),(R,1,58),(R,3,62)]+[(SH,i*.5,38+(i%2)*14) for i in range(8)],
       'bossa':[(K,0,72),(K,1.5,58),(K,2,70),(K,3.5,56)]+[(R,o,66) for o in(0,.75*2,3)]+[(R,2.5,58)]+[(SH,i*.5,42+(i%2)*12) for i in range(8)],
       'funk':[(K,0,108),(K,.75,72),(K,2.25,86),(S,1,100),(S,3,104),(S,1.75,38),(S,2.5,36),(CL,3,70)]+[(H,i*.25,64 if i%2==0 else 40) for i in range(15)]+[(O,3.75,60)],
       'four':[(K,i,104) for i in range(4)]+[(CL,1,86),(CL,3,90)]+[(O,i+.5,58) for i in range(4)]+[(H,i*.25,38) for i in range(16)],
       'swing':[(51,0,60),(51,1,72),(51,1.5,46),(51,2,60),(51,3,72),(51,3.5,46),(K,0,54),(K,2,48),(44,1,56),(44,3,58)],
       'march':[(K,0,92),(S,.5,60),(K,1,84),(S,1.5,66),(K,2,92),(S,2.5,60),(K,3,84),(S,3.5,70),(S,3.75,46),(TB,.5,44),(TB,1.5,44),(TB,2.5,44),(TB,3.5,44)]}[st]
    for b in range(bars):
        last=fill and b%8==7
        for n,o,v in P:
            if last and o>=3 and n in(S,R,CL): continue
            s.note(9,n,t+b*4+o,.1,v,.004)
        if last:
            for j,n in enumerate((38,38,48,45)): s.note(9,n,t+b*4+3+j*.25,.1,66+j*9)
        if b%16==0 and b and st not in('swing','bossa','lofi','soft'): s.note(9,C,t+b*4,.5,74)
B=4
def morning():
    s=Song('morning',104,0,3); s.inst(0,24,92,50); s.inst(1,32,96); s.inst(2,78,78,74,60); s.inst(3,11,70,84,60); s.inst(4,48,46,40,70); s.inst(9,0,84)
    A=['Cadd9','G','Am7','Fmaj7']*2; Bb=['F','G','Em7','Am7','Dm7','G7','C','C7']
    m1="E5:1 G5:.5 A5:.5 G5:1 E5:1 D5:.5 E5:.5 G5:1 D5:2 C5:1 E5:.5 G5:.5 A5:1 G5:1 F5:.5 E5:.5 C5:1 A4:1 r:1 E5:1 G5:.5 A5:.5 C6:1 B5:.5 A5:.5 G5:.5 A5:.5 B5:1 G5:2 A5:.5 G5:.5 E5:1 C5:1 D5:1 E5:.5 D5:.5 C5:3"
    m2="A5:1.5 G5:.5 F5:1 A5:1 B5:1.5 A5:.5 G5:1 D5:1 G5:1.5 F5:.5 E5:1 B4:1 C5:.5 D5:.5 E5:1 A5:2 F5:1 E5:.5 D5:.5 F5:1 A5:1 G5:.5 F5:.5 D5:1 B4:1 D5:1 C5:3 E5:.5 G5:.5 C6:2 r:2"
    t=0; comp(s,0,A[:4],0,4,'strum',60); t=16
    for k,(cs,ml,ins) in enumerate(((A,m1,2),(A,m1,3),(Bb,m2,2),(A,m1,3))):
        comp(s,0,cs,t,4,'strum',62); bass(s,1,cs,t,4,'pop'); drums(s,t,8,'soft' if k==0 else 'pop'); s.mel(ins,ml,t,84,1 if ins==3 else 0)
        if k==3: s.mel(2,m1,t,62)
        if k>1: comp(s,4,cs,t,4,'pad',52,60)
        t+=32
    s.save()
def canon():
    s=Song('canon',76,.06,4); s.inst(0,4,84,56); s.inst(1,33,92); s.inst(2,10,92,72,66); s.inst(3,25,78,44); s.inst(4,49,60,64,80); s.inst(9,0,78)
    C=['D','A','Bm','F#m','G','D','G','A']
    a="F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2"; b="D5:1 F#5:1 A5:1 G5:1 F#5:1 D5:1 F#5:1 E5:1 D5:1 B4:1 D5:1 A5:1 G5:1 B5:1 A5:1 G5:1"
    c="A5:.5 F#5:.25 G5:.25 A5:.5 F#5:.25 G5:.25 A5:.25 A4:.25 B4:.25 C#5:.25 D5:.25 E5:.25 F#5:.25 G5:.25 F#5:.5 D5:.25 E5:.25 F#5:.5 F#4:.25 G4:.25 A4:.25 B4:.25 A4:.25 G4:.25 A4:.25 F#4:.25 G4:.25 A4:.25 G4:.5 B4:.25 A4:.25 G4:.5 F#4:.25 E4:.25 F#4:.25 E4:.25 D4:.25 E4:.25 F#4:.25 G4:.25 A4:.25 B4:.25 G4:.5 B4:.25 A4:.25 B4:.5 C#5:.25 D5:.25 A4:.25 B4:.25 C#5:.25 D5:.25 E5:.25 F#5:.25 G5:.25 A5:.25"
    t=0
    for k,(m,i) in enumerate(((a,2),(b,2),(c,2),(b,3),(c,2),(a,4))):
        comp(s,0,C,t,2,'pad',50,54); comp(s,3,C,t,2,'arp',56,55)
        if k: bass(s,1,C,t,2,'long'); drums(s,t,4,'lofi')
        s.mel(i,m,t,86,0 if i!=2 else 0)
        if k in(3,5): comp(s,4,C,t,2,'pad',46,62)
        if k==5: s.mel(2,b,t,66,1)
        t+=16
    s.mel(2,"D5+F#5+A5:3",t,80); s.note(1,38,t,3,80); s.save()
def cozy():
    s=Song('cozy',78,.1,5); s.inst(0,4,92,58,56); s.inst(1,33,98); s.inst(2,66,64,74,60); s.inst(3,26,74,44,50); s.inst(4,11,66,84,70); s.inst(9,0,84)
    A=['Fmaj9','E7','Am9','Gm7','Fmaj9','E7','Am9','C7']; D=['Dm9','G13','Cmaj9','A7','Dm9','G13','Cmaj9','C7']
    m="E5:1.5 C5:.5 A4:1 G4:1 G#4:.5 B4:.5 D5:1 B4:2 C5:1.5 B4:.5 A4:1 E4:1 r:.5 F4:.5 G4:.5 Bb4:.5 D5:2 E5:1 G5:.5 E5:.5 C5:1 A4:1 B4:.5 D5:.5 E5:1 D5:.5 B4:1.5 A4:3 r:1 r:4"
    n="F5:1 E5:.5 D5:.5 A4:2 B4:.5 D5:.5 F5:1 E5:2 E5:1 D5:.5 B4:.5 G4:2 C#5:.5 E5:.5 G5:1 E5:2 F5:.5 E5:.5 D5:1 C5:.5 A4:1.5 D5:.5 B4:.5 A4:.5 G4:.5 E5:2 D5:.5 C5:3.5 r:4"
    t=0; comp(s,0,A[:4],t,4,'ep',60,52); t=16
    for k,(cs,ml,i) in enumerate(((A,m,3),(D,n,2),(A,m,4))):
        comp(s,0,cs,t,4,'ep',62,52); bass(s,1,cs,t,4,'lofi'); drums(s,t,8,'lofi'); s.mel(i,ml,t,80,1 if i==4 else 0); t+=32
    s.save()
def bossa():
    s=Song('bossa',126,0,6); s.inst(0,24,96,48); s.inst(1,32,100); s.inst(2,73,86,72,60); s.inst(3,11,70,84,60); s.inst(4,0,72,60,50); s.inst(9,0,84)
    A=['Dm7','G7','Cmaj7','A7','Dm7','G7','Cmaj7','Cmaj7']; D=['Fmaj7','Fm','Em7','A7','Dm7','G7','Cmaj7','A7']
    m="A4:1.5 D5:.5 F5:1 E5:.5 D5:.5 B4:1.5 D5:.5 F5:2 E5:1.5 D5:.5 B4:1 G4:1 C#5:.5 E5:.5 G5:1 E5:2 F5:.5 E5:.5 D5:1 A4:1 F5:1 E5:.5 D5:.5 B4:1 G4:1 A4:.5 B4:.5 C5:1.5 E5:.5 G5:2 r:4"
    n="A5:1.5 G5:.5 E5:1 C5:1 Ab5:1.5 G5:.5 F5:1 C5:1 G5:1.5 F#5:.5 G5:1 B4:1 C#5:.5 D5:.5 E5:1 A5:2 F5:1 A5:.5 F5:.5 D5:1 C5:1 B4:.5 C5:.5 D5:1 F5:1 A5:1 G5:3 E5:1 r:4"
    t=0
    for k,(cs,ml,i) in enumerate(((A,m,2),(A,m,3),(D,n,2),(A,m,4),(D,n,2))):
        comp(s,0,cs,t,4,'bossa',60,54); bass(s,1,cs,t,4,'bossa'); drums(s,t,8,'bossa',False); s.mel(i,ml,t,84,1 if i in(3,4) else 0); t+=32
    s.mel(0,"C4+E4+G4+B4+D5:4",t,64); s.note(1,36,t,4,84); s.save()
def ragtime():
    s=Song('ragtime',92,0,7); s.inst(0,0,104,60,46); s.inst(1,32,88); s.inst(2,71,62,84,50); s.inst(9,0,70)
    # The Entertainer (Joplin, 1902), chủ đề A
    A1="E4:.25 C5:.5 E4:.25 C5:.5 E4:.25 C5:1.5 C5+E5:.25 D5+F5:.25 D#5+F#5:.25 E5+G5:.25 C5+E5:.25 D5+F5:.25 E5+G5:.5 B4+D5:.25 D5+F5:.5 C5+E5:1.25"; pk="D4:.25 D#4:.25"
    A2="E4:.25 C5:.5 E4:.25 C5:.5 E4:.25 C5:2 A4:.25 G4:.25 F#4:.25 A4:.25 C5:.25 E5:.5 D5:.25 C5:.25 A4:.25 D5:1.5"
    A3="E4:.25 C5:.5 E4:.25 C5:.5 E4:.25 C5:1.5 C5+E5:.25 D5+F5:.25 D#5+F#5:.25 E5+G5:.25 C5+E5:.25 D5+F5:.25 E5+G5:.5 B4+D5:.25 D5+F5:.5 C5+E5:1.25 C5:.25 D5:.25"
    A4="E5:.25 C5:.25 D5:.25 E5:.5 C5:.25 D5:.25 C5:.25 E5:.25 C5:.25 D5:.25 E5:.5 C5:.25 D5:.25 C5:.25 E5:.25 C5:.25 D5:.25 E5:.5 B4:.25 D5:.5 C5:1.5"
    H=[['C','C7','F','C','C','G7','C','C'],['C','C7','F','C','D7','D7','G7','G7'],['C','C7','F','C','C','G7','C','C'],['C','C7','F','Fm','C','G7','C','C']]
    t=.5; s.mel(0,pk,0,82)
    for rep in range(3):
        for k,m in enumerate((A1,A2,A3,A4)):
            e=s.mel(0,m,t,92); L=8
            if rep==1: s.mel(2,m,t,58)
            if k in(0,1): s.mel(0,pk,t+L-.5,82)
            if k==3 and rep<2: s.mel(0,pk,t+L-.5,82)
            for i,x in enumerate(H[k]):
                r,q=ch(x); b=36+r if r>4 else 48+r; T=t+i
                s.note(0,b,T,.45,84); s.note(1,b if i%2==0 else b-5,T,.6,78)
                for n in voice(x,55): s.note(0,n,T+.5,.4,60)
            if rep: drums(s,t,2,'swing',False)
            t+=L
    s.mel(0,"C4+E4+G4+C5:1",t,96); s.note(1,36,t,1,92); s.save()
def gymno():
    s=Song('gymno',80,0,8); s.inst(0,0,92,60,80); s.inst(1,32,74); s.inst(2,11,80,76,90); s.inst(3,89,60,64,90); s.inst(4,46,58,40,90)
    # Gymnopédie số 1 (Satie, 1888)
    m="r:3 r:3 r:3 r:3 r:1 F#5:1 A5:1 G5:1 F#5:1 C#5:1 B4:1 C#5:1 D5:1 A4:3 F#4:3 F#4:3 F#4:3 F#4:3 r:1 F#5:1 A5:1 G5:1 F#5:1 C#5:1 B4:1 C#5:1 D5:1 A4:3 C#5:3 F#5:3 E4:9"
    bars=['Gmaj7','Dmaj7']*8+['F#m','Bm','Em7','A7','Dmaj7','Dmaj7']; t=0
    for rep in range(2):
        for i,x in enumerate(bars):
            bass(s,1,[x],t+i*3,3,'waltz'); comp(s,0,[x],t+i*3,3,'waltz',50,57)
            if rep or i>3: comp(s,3,[x],t+i*3,3,'pad',36,60)
            if rep: 
                for j,n in enumerate(voice(x,69)[:3]): s.note(4,n,t+i*3+j*.5,2,38)
        s.mel(2 if rep else 0,m,t,80); t+=3*len(bars)
    s.note(0,38,t,3,60); s.mel(0,"A4+C#5+F#5:3",t,54); s.save()
def dream():
    s=Song('dream',68,.04,9); s.inst(0,5,80,50,80); s.inst(1,38,58); s.inst(2,10,84,76,96); s.inst(3,88,62,64,96); s.inst(4,79,64,70,90); s.inst(9,0,54)
    A=['Ebmaj9','Cm9','Abmaj9','Bb'] *2; m="G5:1.5 F5:.5 Eb5:1 Bb4:1 D5:1 Eb5:1 G5:2 C6:1.5 Bb5:.5 G5:1 Eb5:1 F5:3 r:1 Bb5:1.5 G5:.5 F5:1 Eb5:1 G5:1 Eb5:1 D5:2 Eb5:1 F5:1 G5:1 C5:1 Bb4:3 r:1"
    t=0
    for k in range(3):
        comp(s,0,A,t,4,'arp',52,58); comp(s,3,A,t,4,'pad',46,55); bass(s,1,A,t,4,'long')
        if k: drums(s,t,8,'soft',False)
        s.mel(4 if k==1 else 2,m,t,76); t+=32
    s.save()
def turk():
    s=Song('turk',122,0,10); s.inst(0,12,104,58,40); s.inst(1,32,98); s.inst(2,45,86,44,40); s.inst(3,74,80,84,44); s.inst(9,0,86)
    # Rondo alla Turca (Mozart, 1784)
    a="B4:.25 A4:.25 G#4:.25 A4:.25 C5:1 D5:.25 C5:.25 B4:.25 C5:.25 E5:1 F5:.25 E5:.25 D#5:.25 E5:.25 B5:.25 A5:.25 G#5:.25 A5:.25 B5:.25 A5:.25 G#5:.25 A5:.25 C6:1 A5:.5 C6:.5 G5:.12 A5:.13 B5:.25 A5:.5 G5:.5 A5:.5 G5:.12 A5:.13 B5:.25 A5:.5 G5:.5 A5:.5 G5:.12 A5:.13 B5:.25 A5:.5 G5:.5 F#5:.5 E5:1"
    ca=['Am','Am','Am','Am','Am','Am','Am','Am','Em','Em','Em','Em','Em','B7','Em','Em']
    c="E5:.5 F5:.5 G5:.5 G5:.5 A5:.25 G5:.25 F5:.25 E5:.25 D5:1 E5:.5 F5:.5 G5:.5 G5:.5 A5:.25 G5:.25 F5:.25 E5:.25 D5:1 C5:.5 D5:.5 E5:.5 E5:.5 F5:.25 E5:.25 D5:.25 C5:.25 B4:1 C5:.5 D5:.5 E5:.5 E5:.5 F5:.25 E5:.25 D5:.25 C5:.25 B4:1"
    cc=['C','C','G','G','C','C','G','G','Am','Am','E','E','Am','Am','E','E']; t=1
    def bk(cs,t,st):
        for i,x in enumerate(cs):
            r,q=ch(x); b=36+r if r>=4 else 48+r; s.note(1,b if i%2==0 else b+7,t+i,.5,90)
            for n in voice(x,55): s.note(2,n,t+i+.5,.3,70)
        drums(s,t,4,st)
    for k,(m,h,i,o) in enumerate(((a,ca,0,0),(a,ca,3,0),(c,cc,0,1),(c,cc,3,1),(a,ca,0,0),(c,cc,0,1),(a,ca,3,0),(c,cc,0,1))):
        s.mel(i,m,t-1 if m is a else t-1,90,o); 
        if k in(4,5,7): s.mel(3 if i==0 else 0,m,t-1,70,o)
        bk(h,t,'march' if k<4 else 'pop'); t+=16
    s.mel(0,"A4+C5+E5+A5:1",t,100); s.save()
def funk():
    s=Song('funk',112,.03,11); s.inst(0,16,74,50,30); s.inst(1,36,104); s.inst(2,61,86,76,40); s.inst(3,28,78,40,24); s.inst(4,56,80,80,40); s.inst(9,0,96)
    A=['Em7','A9','Em7','A9','Cmaj7','D','Em7','B7']; D=['Am7','D9','Gmaj7','Cmaj7','Am7','B7','Em7','Em7']
    m="E5:.5 G5:.25 A5:.75 B5:.5 r:.5 A5:.25 G5:.25 A5:.5 E5:.5 r:3.5 B5:.5 D6:.25 B5:.75 A5:.5 r:.5 G5:.25 A5:.25 G5:.5 E5:.5 r:3.5 G5:.75 A5:.75 B5:.5 D6:1 B5:1 A5:.75 G5:.75 F#5:.5 A5:2 G5:.5 E5:.5 r:.5 D5:.25 E5:.25 G5:.5 E5:1.5 F#5:.5 A5:.5 B5:1 r:2"
    n="C6:1.5 B5:.5 A5:1 E5:1 F#5:.5 A5:.5 C6:1 A5:2 B5:1.5 A5:.5 G5:1 D5:1 E5:.5 G5:.5 B5:1 G5:2 A5:.75 B5:.75 C6:.5 E6:1 C6:1 B5:.75 A5:.75 F#5:.5 D#5:2 E5:.5 G5:.5 B5:.5 E6:1.5 r:1 r:4"
    t=0; bass(s,1,A[:2],0,4,'funk'); drums(s,0,2,'funk',False); t=8
    for k,(cs,ml) in enumerate(((A,m),(A,m),(D,n),(A,m))):
        bass(s,1,cs,t,4,'funk'); drums(s,t,8,'funk'); comp(s,3,cs,t,4,'stab',74,57); comp(s,0,cs,t,4,'pad',40,55)
        s.mel(2 if k!=1 else 4,ml,t,92,-1); 
        if k==3: s.mel(4,ml,t,74)
        t+=32
    s.save()
def rush():
    s=Song('rush',138,0,12); s.inst(0,81,64,54,30); s.inst(1,38,96); s.inst(2,80,70,72,44); s.inst(3,90,60,50,50); s.inst(4,13,84,84,40); s.inst(9,25,92)
    A=['Am','F','C','G']*2; D=['F','G','Em','Am','F','G','C','E7']
    m="A5:.5 A5:.5 C6:.5 A5:.5 r:.5 G5:.5 E5:1 F5:.5 F5:.5 A5:.5 F5:.5 r:.5 E5:.5 C5:1 E5:.5 G5:.5 C6:.5 G5:.5 r:.5 E5:.5 G5:1 D5:.5 G5:.5 B5:.5 D6:.5 B5:2 A5:.5 A5:.5 C6:.5 A5:.5 r:.5 E6:.5 D6:1 C6:.5 A5:.5 F5:.5 A5:.5 C6:2 G5:.5 C6:.5 E6:.5 C6:.5 r:.5 D6:.5 E6:1 D6:.5 B5:.5 G5:.5 B5:.5 A5:2"
    n="C6:1.5 A5:.5 F5:1 A5:1 D6:1.5 B5:.5 G5:1 B5:1 E6:1.5 B5:.5 G5:1 E5:1 A5:.5 B5:.5 C6:1 A5:2 F5:.5 A5:.5 C6:.5 F6:.5 E6:1 C6:1 D6:.5 B5:.5 G5:.5 D6:.5 B5:2 C6:1 E6:1 G6:1 E6:1 E6:.5 D6:.5 B5:.5 G#5:.5 E5:2"
    t=0
    for k,(cs,ml) in enumerate(((A,m),(D,n),(A,m),(D,n),(A,m))):
        bass(s,1,cs,t,4,'oct'); drums(s,t,8,'four'); comp(s,3,cs,t,4,'pad',50,57); comp(s,4,cs,t,4,'arp',62,69); s.mel(2,ml,t,86,-1); 
        if k>1: s.mel(4,ml,t,70)
        t+=32
    s.save()
def joy():
    s=Song('joy',118,0,13); s.inst(0,24,86,46); s.inst(1,33,98); s.inst(2,56,72,76,50); s.inst(3,9,80,84,60); s.inst(4,48,66,56,66); s.inst(9,0,92)
    # Khúc hoan ca (Beethoven, 1824)
    a="E5:1 E5:1 F5:1 G5:1 G5:1 F5:1 E5:1 D5:1 C5:1 C5:1 D5:1 E5:1 E5:1.5 D5:.5 D5:2 E5:1 E5:1 F5:1 G5:1 G5:1 F5:1 E5:1 D5:1 C5:1 C5:1 D5:1 E5:1 D5:1.5 C5:.5 C5:2"
    b="D5:1 D5:1 E5:1 C5:1 D5:1 E5:.5 F5:.5 E5:1 C5:1 D5:1 E5:.5 F5:.5 E5:1 D5:1 C5:1 D5:1 G4:2 E5:1 E5:1 F5:1 G5:1 G5:1 F5:1 E5:1 D5:1 C5:1 C5:1 D5:1 E5:1 D5:1.5 C5:.5 C5:2"
    A=['C','G','Am','G','C','G','C','C']; D=['G','G','Em','Am','C','G','C','C']; t=0
    comp(s,0,['C','G'],0,4,'strum',62); drums(s,0,2,'pop',False); t=8
    for k,(cs,ml,i) in enumerate(((A,a,3),(D,b,2),(A,a,2),(D,b,3))):
        comp(s,0,cs,t,4,'strum',64); bass(s,1,cs,t,4,'pop'); drums(s,t,8,'pop'); s.mel(i,ml,t,88,1 if i==3 else 0)
        if k>1: s.mel(5-i,ml,t,70,1 if i==2 else 0); comp(s,4,cs,t,4,'pad',54,60)
        t+=32
    s.mel(0,"C4+E4+G4+C5:2",t,90); s.mel(2,"C5+E5+G5:2",t,90); s.note(1,36,t,2,100); s.note(9,49,t,1,90); s.save()
ALL=dict(morning=morning,canon=canon,cozy=cozy,bossa=bossa,ragtime=ragtime,gymno=gymno,dream=dream,turk=turk,funk=funk,rush=rush,joy=joy)
if __name__=='__main__':
    os.makedirs('/tmp/mus',exist_ok=True)
    for k in sys.argv[1:] or ALL: ALL[k]()
