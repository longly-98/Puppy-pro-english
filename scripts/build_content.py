#!/usr/bin/env python3
"""Biên dịch content/*.txt -> www/content.js, tự thêm phiên âm Mỹ và kiểm tra lỗi soạn bài.
Cần: pip install cmudict"""
import cmudict, glob, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CUM = dict(l.strip().split(' => ', 1) for l in open(ROOT+'/content/dich/cumtu.txt', encoding='utf8') if ' => ' in l)
D = cmudict.dict()
VOW = dict(AA='ɑ', AE='æ', AH='ʌ', AO='ɔ', AW='aʊ', AY='aɪ', EH='ɛ', ER='ɝ', EY='eɪ', IH='ɪ', IY='i', OW='oʊ', OY='ɔɪ', UH='ʊ', UW='u')
CON = dict(B='b', CH='tʃ', D='d', DH='ð', F='f', G='ɡ', HH='h', JH='dʒ', K='k', L='l', M='m', N='n', NG='ŋ', P='p', R='r', S='s', SH='ʃ', T='t', TH='θ', V='v', W='w', Y='j', Z='z', ZH='ʒ')
ONSET = {'PR','PL','BR','BL','TR','DR','KR','KL','GR','GL','FR','FL','THR','SHR','SP','ST','SK','SM','SN','SL','SW','TW','KW','DW','PY','BY','KY','FY','MY','VY','HHY','GY','SPR','SPL','STR','SKR','SKW','SKY','SPY'}
# Từ có nhiều cách đọc hoặc cần chọn đúng nghĩa
FIX = {'live':'lɪv','content':'ˈkɑntɛnt','refund':'ˈriˌfʌnd','import':'ɪmˈpɔrt','estimate':'ˈɛstəmət','error':'ˈɛrɚ','server':'ˈsɝvɚ',
 'refactor':'riˈfæktɚ','screenshot':'ˈskrinˌʃɑt','downtime':'ˈdaʊnˌtaɪm','stand-up':'ˈstændˌʌp','must-have':'ˈmʌstˌhæv','trade-off':'ˈtreɪdˌɔf','on':'ɑn','usability':'ˌjuzəˈbɪləti','chatbot':'ˈtʃætˌbɑt','self-esteem':'ˌsɛlfəˈstim','barcode':'ˈbɑrˌkoʊd','toothache':'ˈtuˌθeɪk','influencer':'ˈɪnfluənsɚ','stomachache':'ˈstʌməkˌeɪk','consignee':'ˌkɑnsaɪˈni','onboarding':'ˈɑnˌbɔrdɪŋ','content':'ˈkɑntɛnt','record':'ˈrɛkɚd','present':'ˈprɛzənt','project':'ˈprɑdʒɛkt','export':'ɪkˈspɔrt',
 'cough':'kɔf','advice':'ədˈvaɪs','probably':'ˈprɑbəbli','actually':'ˈæktʃuəli','immediately':'ɪˈmidiətli',
 'headache':'ˈhɛdˌeɪk','passport':'ˈpæsˌpɔrt','password':'ˈpæsˌwɝd','backup':'ˈbækˌʌp','enjoy':'ɪnˈdʒɔɪ','carry-on':'ˈkæriˌɑn','self-employed':'ˌsɛlfɪmˈplɔɪd','work-life':'ˈwɝkˌlaɪf','uptime':'ˈʌpˌtaɪm','wireframe':'ˈwaɪɚˌfreɪm','dropdown':'ˈdrɑpˌdaʊn','pop-up':'ˈpɑpˌʌp','tooltip':'ˈtulˌtɪp','coworking':'ˈkoʊˌwɝkɪŋ','headhunter':'ˈhɛdˌhʌntɚ','mockup':'ˈmɑkˌʌp','buy-in':'ˈbaɪˌɪn','kickoff':'ˈkɪkˌɔf','replica':'ˈrɛplɪkə','minutes':'ˈmɪnəts','discount':'ˈdɪskaʊnt','address':'əˈdrɛs','lead':'lid','for':'fɔr','a':'ə','to':'tu'}
def ipa1(w):
    if w in FIX: return FIX[w]
    p = D.get(w)
    if not p: raise KeyError(w)
    p = p[0]; vi = [i for i, x in enumerate(p) if x[-1].isdigit()]
    starts = {}
    for n, i in enumerate(vi):
        lo = vi[n-1]+1 if n else 0; s = i
        while s > lo and (n == 0 or i-s == 0 and p[s-1] != 'NG' or ''.join(p[s-1:i]) in ONSET): s -= 1
        starts[s] = p[i][-1]
    out = ''
    for i, x in enumerate(p):
        nx = [p[j][-1] for j in vi if j >= i][1:2]  # trọng âm của âm tiết kế tiếp
        if len(vi) > 1 and (starts.get(i) == '1' or starts.get(i) == '2' and nx != ['1']): out += 'ˈ' if starts[i] == '1' else 'ˌ'
        if x[-1].isdigit():
            b, s = x[:-1], x[-1]
            out += 'ə' if b == 'AH' and s == '0' else 'ɚ' if b == 'ER' and s == '0' else VOW[b]
        else: out += CON[x]
    return out
def ipa(t): return '/' + ' '.join(ipa1(w) for w in t.lower().split()) + '/'
def form(word, ex):
    """Dạng của từ xuất hiện trong câu ví dụ, dùng cho bài điền từ."""
    w = word.lower(); st = w[:-1] if w.endswith(('e', 'y')) else w
    for pat in (re.escape(w), re.escape(w)+r'(?:s|es|d|ed|ing|r|er)', re.escape(st)+r'(?:ies|ied|ing|es|ed)', re.escape(w)+re.escape(w[-1])+r'(?:ed|ing|er)'):
        m = re.search(r"\b"+pat+r"\b(?!')", ex, re.I)
        if m: return m.group(0)
    if ' ' in w:
        a, b = w.split(' ', 1); m = re.search(r'\b'+re.escape(a)+r'(?:s|ed|d)? '+re.escape(b)+r'\b', ex, re.I)
        if m: return m.group(0)
    return ''
units, errs, warn = [], [], []
def opts(s): return [o.strip() for o in s.split('|')]
for f in sorted(glob.glob(ROOT+'/content/*.txt')):
    u = None
    for n, line in enumerate(open(f, encoding='utf8'), 1):
        line = line.rstrip('\n')
        if not line.strip(): continue
        k, x = line[0], line[2:]
        at = f'{os.path.basename(f)}:{n}'
        try:
            if k == '#':
                a = opts(x); u = dict(id=a[0], lv=a[1], ic=a[2], vi=a[3], en=a[4], v=[], g=None, q=[], s=[], d=None, r=None, w=None); units.append(u)
            elif k == 'V':
                w, vi, ex, exv = x.split(' = '); fm = form(w, ex)
                if not fm: warn.append(f'{at} "{w}" không có trong câu ví dụ')
                u['v'].append([w, vi, ex, exv, ipa(w), fm])
            elif k == 'G': t, b = x.split(' :: '); u['g'] = [t, b.split('//')]
            elif k == 'Q':
                a, e = x.rsplit(' > ', 1); a = opts(a); assert len(a) == 4 and '___' in a[0]; assert len(set(a[1:])) == 3
                u['q'].append([a[0], a[1:], e])
            elif k == 'S': a, b = x.split(' = '); u['s'].append([a, b])
            elif k == 'D':
                a = opts(x); nm, em = a[0].rsplit(' ', 1); u['d'] = dict(n=nm, e=em, c=a[1], t=[])
            elif k == 'N': a, b = x.split(' = '); u['d']['t'].append([a, b, [], []])
            elif k == '+': u['d']['t'][-1][2].append(x)
            elif k == '-': a, b = x.split(' > '); u['d']['t'][-1][3].append([a, b])
            elif k == 'R': u['r'] = dict(t=x, x='', q=[])
            elif k == 'T': u['r']['x'] = x
            elif k == '?': a = opts(x); assert len(a) == 4; u['r']['q'].append([a[0], a[1:]])
            elif k == 'W':
                a = opts(x); kw = a[1].split(','); u['w'] = [a[0], kw, a[2]]
                for z in kw:
                    if z.lower() not in a[2].lower(): errs.append(f'{at} bài mẫu thiếu "{z}"')
            else: errs.append(f'{at} dòng lạ: {line[:40]}')
        except KeyError as e: errs.append(f'{at} thiếu phiên âm {e}')
        except Exception as e: errs.append(f'{at} {type(e).__name__} {e}: {line[:60]}')
for u in units:
    if len(u['v']) != 8 or len(u['q']) != 4 or len(u['s']) != 4 or len(u['r']['q']) != 3: errs.append(f"{u['id']} thiếu mục")
    if not all(t[2] and t[3] for t in u['d']['t']): errs.append(f"{u['id']} hội thoại thiếu lựa chọn")
ws = {}
for u in units:
    for v in u['v']: ws.setdefault(v[0], []).append(u['id'])
for w, l in ws.items():
    if len(l) > 1: warn.append(f'từ "{w}" lặp ở {l}')
# ---- Kho từ, phản xạ, đề viết ----
bank, reply, essay, nth = [], [], [], {}
for n, line in enumerate(open(ROOT+'/content/kho/1-tu-vung.txt', encoding='utf8').read().splitlines() + open(ROOT+'/content/kho/1b-tu-vung.txt', encoding='utf8').read().splitlines(), 1):  # thêm chủ đề mới vào tệp 1b để số thứ tự bài cũ không đổi
    line = line.strip()
    if line.startswith('#'):
        tr, ic, vi, en = opts(line[1:]); bank.append(dict(tr=tr, ic=ic, vi=vi, en=en, w=[]))
    elif line:
        for x in line.split(';'):
            w, vi, c = x.split('=')
            if w in ws or w in nth: warn.append(f'kho: "{w}" đã có, bỏ qua'); continue
            nth[w] = 1
            try: bank[-1]['w'].append([w, vi, c, CUM.get(c) or errs.append('thiếu nghĩa cụm từ: '+c) or '', ipa(w), form(w, c)])
            except KeyError as e: errs.append(f'kho: thiếu phiên âm {e}')
for b in bank:
    if len(b['w']) < 12: errs.append(f"kho {b['vi']}: chỉ còn {len(b['w'])} từ")
for line in open(ROOT+'/content/kho/2-phan-xa.txt', encoding='utf8'):
    if line[0] != '#' and line.strip():
        lv, a, b = opts(line); reply.append([lv, a.split(' = '), b.split(' = ')])
for line in open(ROOT+'/content/kho/3-viet.txt', encoding='utf8'):
    if line[0] != '#' and line.strip():
        lv, q, kw, sm = opts(line); kw = kw.split(','); essay.append([lv, q, kw, sm])
        for z in kw:
            if z.lower() not in sm.lower(): errs.append(f'đề viết: mẫu thiếu "{z}": {q}')
# ---- Kho luyện dạng bài và đề thi ----
def rows(f): return [l.rstrip('\n') for l in open(f'{ROOT}/content/kho/{f}.txt', encoding='utf8') if l.strip()]
def body(f): return [l for l in rows(f) if l[0] != '#']
def q4(l, k=4): a = opts(l); assert len(a) == k+1 and len(set(a[1:])) == k, l; return [a[0], a[1:]]
def note(l): a, e = l.rsplit(' > ', 1); return a, e
KHO = dict(DOC=[], CLO=[], MCQ=[], ERR=[], XF=[], GRP=[], PHO=[], PIC=[], ASK=[], DLG=[], TLK=[], SW=[])
for l in rows('4-doc'):
    k, x = l[0], l[2:]
    if k == '#': a = opts(x); KHO['DOC'].append(dict(lv=a[0], k=a[1], t=a[2], x=[], q=[], f=[]))
    elif k == 'T': KHO['DOC'][-1]['x'].append(x)
    elif k == '?': KHO['DOC'][-1]['q'].append(q4(x))
    elif k == 'F': a = opts(x); assert a[1] in 'TFN'; KHO['DOC'][-1]['f'].append(a)
for l in body('5-dien-doan'):
    lv, k, t, x = l.split(' | ', 3); g = [z.split('|') for z in re.findall(r'\[([^\]]+)\]', x)]
    for z in g:
        if len(z) != 4 or len(set(z)) != 4: errs.append(f'điền đoạn {t}: {z}')
    KHO['CLO'].append(dict(lv=lv, k=k, t=t, x=re.split(r'\[[^\]]+\]', x), g=g))
for l in body('6-trac-nghiem'):
    a, e = note(l); lv, r = a.split(' | ', 1); q, o = q4(r); assert '___' in q, l; KHO['MCQ'].append([lv, q, o, e])
for l in body('7-tim-loi'):
    a, e = note(l); lv, x = a.split(' | ', 1); parts = [[(m[1] or m[2]) + m[4], m[3] + m[4] if m[3] else ''] for m in re.finditer(r'(?:\{([^}]*)\}|\[([^|\]]*)\|([^\]]*)\])(,?)', x)]; end = x[-1] if x[-1] in '.?' else ''
    if sum(1 for z in parts if z[1]) != 1 or not 3 <= len(parts) <= 6: errs.append('tìm lỗi: '+l)
    KHO['ERR'].append([lv, parts, end, e])
for l in body('8-bien-doi'):
    a, e = note(l); lv, q, st, an = opts(a); an = [z.strip() for z in an.split('//')]
    for z in an:
        if not z.startswith(st): errs.append(f'biến đổi: "{z}" không bắt đầu bằng "{st}"')
    KHO['XF'].append([lv, q, st, an, e])
for l in body('9-nhom-tu'): a = opts(l); KHO['GRP'].append([a[0], [[z.split(':', 1)[0].strip(), [w.strip() for w in z.split(':', 1)[1].split(',')]] for z in a[1:]]])
for l in body('10-phat-am'):
    a, e = note(l); a = opts(a); assert len(a) == 6 and all(z.count('_') == 2 for z in a[2:]), l; KHO['PHO'].append([a[0], a[1], a[2:], e])
for l in body('11-tranh'): KHO['PIC'].append(q4(l))
for l in body('12-hoi-dap'): lv, r = l.split(' | ', 1); KHO['ASK'].append([lv, *q4(r, 3)])
for f, key in (('13-hoi-thoai', 'DLG'), ('14-doc-thoai', 'TLK')):
    for l in rows(f)[1:]:
        if l[0] == '#': a = opts(l[1:]); KHO[key].append(dict(lv=a[0], t=a[1], x=[], q=[]))
        elif l[0] == '?': KHO[key][-1]['q'].append(q4(l[2:]))
        elif key == 'DLG': assert l[:3] in ('W: ', 'M: '), l; KHO[key][-1]['x'].append([l[0], l[3:]])
        else: KHO[key][-1]['x'].append(l[2:])
for l in body('15-noi-viet'):
    k, lv, q, kw, sm = opts(l); kw = kw.split(','); KHO['SW'].append([k, lv, q, kw, sm])
    for z in kw:
        if z.lower() not in sm.lower(): errs.append(f'nói viết: mẫu thiếu "{z}": {q}')
# ---------- Bản dịch ----------
def dich(f):
    o, k = {}, None
    for l in open(f'{ROOT}/content/dich/{f}.txt', encoding='utf8'):
        l = l.strip()
        if l.startswith('# '): k = l[2:]; o[k] = []
        elif l: o.setdefault(k, []).append(l)
    return o
def gan(key, f):
    T = dich(f)
    for d in KHO[key]:
        v = T.pop(d['t'], []); n = 1 if key == 'CLO' else len(d['x'])
        if len(v) != n: errs.append(f'dịch {f}: "{d["t"]}" có {len(v)} dòng, cần {n}')
        d['v'] = v
    for k in T: errs.append(f'dịch {f}: thừa "{k}"')
for a_, b_ in (('DOC', 'doc'), ('CLO', 'dien'), ('DLG', 'thoai'), ('TLK', 'noi')): gan(a_, b_)
T = dich('baihoc')
for u in units:
    if len(T.get(u['id'], [])) != 1: errs.append('dịch baihoc: thiếu '+u['id'])
    else: u['r']['v'] = T[u['id']][0]
for key, f in (('ASK', 'hoidap'), ('PIC', 'tranh')):
    v = dich(f)[None]
    if len(v) != len(KHO[key]): errs.append(f'dịch {f}: {len(v)} dòng, cần {len(KHO[key])}')
    for x, l in zip(KHO[key], v): x.append(l.split(' > ') if key == 'ASK' else l)
GL = {}
for l in open(ROOT+'/content/dich/tudien.txt', encoding='utf8'):
    cur = None
    for z in l.strip().split('; '):
        m = re.match(r"([A-Za-z.' -]+)=(.+)", z)
        if m:
            cur = m[1].lower()
            try: ip = ipa(m[1].replace("'", "'")) if re.fullmatch(r"[A-Za-z']+", m[1]) and D.get(cur) else ''
            except Exception: ip = ''
            GL[cur] = [m[2], ip]
        elif cur: GL[cur][0] += '; '+z
# câu hỏi và đáp án: khóa là mã băm của câu tiếng Anh đã bỏ dấu, để không lặp lại chữ
def khoa(t): return re.sub(r'[^a-z0-9]+', ' ', t.lower()).strip()
def bam(t):
    h = 5381
    for c in khoa(t): h = ((h*33) & 0xffffffff) ^ ord(c)
    r = ''
    while h: h, d = divmod(h, 36); r = '0123456789abcdefghijklmnopqrstuvwxyz'[d]+r
    return r or '0'
TV, goc = {}, {}
def them(en, vi):
    k = bam(en)
    if k in goc and goc[k] != khoa(en): errs.append('dịch câu hỏi: trùng mã '+en)
    if k not in TV: TV[k] = vi; goc[k] = khoa(en)
for l in open(ROOT+'/content/dich/cauhoi.txt', encoding='utf8'):
    if ' => ' in l: them(*l.strip().split(' => ', 1))
can = lambda t, w: TV.get(bam(t)) or errs.append(f'dịch câu hỏi, thiếu ({w}): {t}')
for x in KHO['MCQ']: v = can(x[1].replace('___', x[2][0]), 'trắc nghiệm'); v and them(x[1], v)
for x in KHO['ERR']: v = can(' '.join(p[1] or p[0] for p in x[1])+x[2], 'tìm lỗi'); v and them(' '.join(p[0] for p in x[1])+x[2], v)
for x in KHO['XF']: can(x[1], 'viết lại'); [can(z, 'viết lại') for z in x[3]]
for u in units:
    for q in u['q']:
        t = q[0]
        for z in (q[1][0].split(' / ') if t.count('___') > 1 else [q[1][0]]): t = t.replace('___', '' if z[0] == '(' else z, 1).replace('  ', ' ')
        v = can(t, u['id']); v and them(q[0], v)
    for q in u['r']['q']: can(q[0], u['id']); [can(z, u['id']) for z in q[1]]
    for t in u['d']['t']: can(t[2][0], u['id']); [can(z[0], u['id']) for z in t[3]]
    can(u['w'][2], u['id'])
for d in KHO['DOC']+KHO['DLG']+KHO['TLK']:
    for q in d['q']: can(q[0], d['t']); [can(z, d['t']) for z in q[1]]
    for f in d.get('f', []): can(f[0], d['t'])
for x in KHO['PIC']: [can(z, 'tranh') for z in x[1][1:]]; them(x[1][0], x[2])
for x in KHO['ASK']: [can(z, 'hỏi đáp') for z in x[2][1:]]; them(x[1], x[3][0]); them(x[2][0], x[3][1])
for x in KHO['SW']: can(x[2], 'nói viết'); can(x[4], 'nói viết')
for x in essay: can(x[3], 'bài mẫu')
TEN = dict(l.strip().split(' => ', 1) for l in open(ROOT+'/content/dich/ten.txt', encoding='utf8') if ' => ' in l)
for t in [d['t'] for d in KHO['DOC']+KHO['CLO']+KHO['DLG']+KHO['TLK']]+[d['k'] for d in KHO['DOC']+KHO['CLO'] if d['k'] != 'Email']+[u['g'][0] for u in units]:
    if t not in TEN: errs.append('thiếu tên tiếng Anh: '+t)
# ---------- Truyện dài kỳ ----------
SG, WHO = [], {'N','MI','AV','LE','GR','PR','VI','SA','BI','DR'}
for f in sorted(glob.glob(ROOT+'/content/truyen/*.txt')):
    for l in [z.rstrip('\n') for z in open(f, encoding='utf8') if z.strip()]:
        a = [z.strip() for z in l.split(' | ')]
        try:
            if l.startswith('## '): SG.append(dict(ic=a[0][3:], n=a[1], d=a[2], e=[], m=None)); continue
            C = SG[-1]
            if l.startswith('# '): C['e'].append(dict(t=a[0][2:], ic=a[1], p=a[2], w=[], x=[])); continue
            if l.startswith('%% '): C['m'] = dict(n=a[0][3:], e=a[1], c=a[2], v=a[3], t=[]); continue
            if C['m']:
                T = C['m']['t']
                if l[0] == '+': T[-1][2].append(l[2:])
                elif l[0] == '-': assert len(a) == 2; T[-1][3].append([a[0][2:], a[1]])
                else: assert len(a) == 2; T.append([a[0], a[1], [], []])
                continue
            X = C['e'][-1]['x']
            if l[0] == '!': assert len(a) == 2; C['e'][-1]['w'].append([a[0][2:], a[1]])
            elif l[0] == '?': assert len(a) == 4 and len(set(a)) == 4; X.append(['q', a[0][2:], a[1:]])
            elif l[0] in '/^': assert len(a) == 2; X.append(['o' if l[0] == '/' else 'm', a[0][2:], a[1]])
            elif l[0] == '>': X.append(['c', a[0][2:], a[1], []])
            elif l[0] == '-': assert X[-1][0] == 'c' and len(a) == 3; X[-1][3].append([a[0][2:], a[1], a[2]])
            else:
                m = re.match(r'(?:@(\w+)=(\w+) )?([A-Z]{1,2}): (.+)$', a[0]); assert m and m[3] in WHO and len(a) == 2
                X.append(['s', m[3], m[4], a[1]] + ([[m[1], m[2]]] if m[1] else []))
        except Exception: errs.append(f'truyện {os.path.basename(f)}: {l[:90]}')
for C in SG:
    for e in C['e']:
        if len(e['w']) != 3: errs.append('truyện, thiếu câu hay: '+e['t'])
    if not C['m'] or any(len(t[2]) != 1 or len(t[3]) != 2 for t in C['m']['t']): errs.append('truyện, nhiệm vụ: '+C['n'])
for C in SG:
    for e in C['e']:
        for x in e['x']:
            if x[0] == 'q': can(x[1], e['t']); [can(z, e['t']) for z in x[2]]
    for t in C['m']['t']: can(t[2][0], C['n']); [can(z[0], C['n']) for z in t[3]]
keys = {x[1]: {o[0] for o in x[3]} for C in SG for e in C['e'] for x in e['x'] if x[0] == 'c'}
for C in SG:
    for e in C['e']:
        for x in e['x']:
            if x[0] == 's' and len(x) > 4 and x[4][1] not in keys.get(x[4][0], ()): errs.append(f'truyện, điều kiện lạ {x[4]}: {e["t"]}')
print('\n'.join(['LỖI '+e for e in errs]+['Lưu ý '+w for w in warn]))
if errs: sys.exit(1)
open(ROOT+'/www/content.js', 'w', encoding='utf8').write('/* Tự sinh bởi scripts/build_content.py. Sửa ở content/*.txt */\nvar UNITS='+json.dumps(units, ensure_ascii=False, separators=(',', ':'))+';\n')
J = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
open(ROOT+'/www/bank.js', 'w', encoding='utf8').write('/* Tự sinh từ content/kho */\nvar BANK='+J(bank)+',REPLY='+J(reply)+',ESSAY='+J(essay)+';\n')
open(ROOT+'/www/truyen.js', 'w', encoding='utf8').write('/* Tự sinh từ content/truyen: truyện dài kỳ */\nvar SAGA='+J(SG)+';\n')
# ---------- Giải thích đáp án ----------
GIAI = {'hoi': {}, 'nhom': {}, 'dien': {}, 'bai': {}}
for l in open(ROOT+'/content/dich/giaithich.txt', encoding='utf8'):
    if l[0] == '#' or not l.strip(): continue
    z = [y.strip() for y in l.strip().split(' ; ')]
    if z[0] in ('hoi', 'nhom'): GIAI[z[0]][z[1]] = z[2]
    elif z[0] == 'dienvi':
        d = KHO['CLO'][int(z[1])]; GIAI.setdefault('vi', {})[z[1]] = z[2:]
        if len(z)-2 != len(d['g']): errs.append('chỗ điền: lệch số '+z[1])
        for y in z[2:]:
            if y != '-' and d['v'][0].count(y.replace('[', '').replace(']', '')) != 1: errs.append(f'chỗ điền {z[1]}: {y}')
    elif z[0] == 'dien': GIAI['dien'][z[1]] = z[2:]
    else: GIAI['bai'].setdefault(z[0], {})[z[1]] = [[int(i) for i in z[2].split(',')]] + z[3:]
open(ROOT+'/www/dich.js', 'w', encoding='utf8').write('/* Tự sinh từ content/dich: nghĩa từ (GL) và bản dịch câu hỏi, đáp án (TV) */\nvar GL='+J(GL)+',\nTV='+J(TV)+',\nTEN='+J(TEN)+',\nGIAI='+J(GIAI)+';\n')
# ---------- Ảnh thật của câu hỏi tả tranh ----------
import base64
ANH, NGUON = {}, []
for l in open(ROOT+'/content/anh/nguon.txt', encoding='utf8'):
    if l.strip() and l[0] != '#':
        k, t, tg, gp = [z.strip() for z in l.split(' | ')]
        ANH[k] = base64.b64encode(open(f'{ROOT}/content/anh/{k}.webp', 'rb').read()).decode(); NGUON.append([t, tg, gp])
assert [x[0] for x in KHO['PIC'] if x[0] not in ANH] == [], 'câu hỏi thiếu ảnh'
open(ROOT+'/www/anh.js', 'w', encoding='utf8').write('/* Tự sinh từ content/anh: ảnh thật, giấy phép tự do, nguồn ở cuối tệp */\nvar ANH='+J(ANH)+',\nNGUON='+J(NGUON)+';\n')
open(ROOT+'/www/kho.js', 'w', encoding='utf8').write('/* Tự sinh từ content/kho: bài luyện và đề thi */\nvar '+',\n'.join(k+'='+J(v) for k, v in KHO.items())+';\n')
print(', '.join(f'{k} {len(v)}' for k, v in KHO.items()))
print(len(bank), 'chủ đề,', sum(len(b['w']) for b in bank), 'từ kho,', len(reply), 'cặp phản xạ,', len(essay), 'đề viết')
print(len(units), 'bài,', sum(len(u['v']) for u in units), 'từ,', sum(len(u['d']['t']) for u in units), 'lượt hội thoại')
