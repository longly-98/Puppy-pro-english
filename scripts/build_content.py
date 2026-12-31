#!/usr/bin/env python3
"""Biên dịch content/*.txt -> www/content.js, tự thêm phiên âm Mỹ và kiểm tra lỗi soạn bài.
Cần: pip install cmudict"""
import cmudict, glob, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = cmudict.dict()
VOW = dict(AA='ɑ', AE='æ', AH='ʌ', AO='ɔ', AW='aʊ', AY='aɪ', EH='ɛ', ER='ɝ', EY='eɪ', IH='ɪ', IY='i', OW='oʊ', OY='ɔɪ', UH='ʊ', UW='u')
CON = dict(B='b', CH='tʃ', D='d', DH='ð', F='f', G='ɡ', HH='h', JH='dʒ', K='k', L='l', M='m', N='n', NG='ŋ', P='p', R='r', S='s', SH='ʃ', T='t', TH='θ', V='v', W='w', Y='j', Z='z', ZH='ʒ')
ONSET = {'PR','PL','BR','BL','TR','DR','KR','KL','GR','GL','FR','FL','THR','SHR','SP','ST','SK','SM','SN','SL','SW','TW','KW','DW','PY','BY','KY','FY','MY','VY','HHY','GY','SPR','SPL','STR','SKR','SKW','SKY','SPY'}
# Từ có nhiều cách đọc hoặc cần chọn đúng nghĩa
FIX = {'live':'lɪv','content':'ˈkɑntɛnt','refund':'ˈriˌfʌnd','import':'ɪmˈpɔrt','estimate':'ˈɛstəmət','error':'ˈɛrɚ','server':'ˈsɝvɚ',
 'refactor':'riˈfæktɚ','screenshot':'ˈskrinˌʃɑt','downtime':'ˈdaʊnˌtaɪm','stand-up':'ˈstændˌʌp','must-have':'ˈmʌstˌhæv','trade-off':'ˈtreɪdˌɔf','on':'ɑn','usability':'ˌjuzəˈbɪləti','chatbot':'ˈtʃætˌbɑt','self-esteem':'ˌsɛlfəˈstim','barcode':'ˈbɑrˌkoʊd','toothache':'ˈtuˌθeɪk','influencer':'ˈɪnfluənsɚ','stomachache':'ˈstʌməkˌeɪk','consignee':'ˌkɑnsaɪˈni','onboarding':'ˈɑnˌbɔrdɪŋ','content':'ˈkɑntɛnt','record':'ˈrɛkɚd','present':'ˈprɛzənt','project':'ˈprɑdʒɛkt','export':'ɪkˈspɔrt',
 'cough':'kɔf','advice':'ədˈvaɪs','probably':'ˈprɑbəbli','actually':'ˈæktʃuəli','immediately':'ɪˈmidiətli',
 'headache':'ˈhɛdˌeɪk','passport':'ˈpæsˌpɔrt','password':'ˈpæsˌwɝd','backup':'ˈbækˌʌp','enjoy':'ɪnˈdʒɔɪ','discount':'ˈdɪskaʊnt','address':'əˈdrɛs','lead':'lid','for':'fɔr','a':'ə','to':'tu'}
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
for n, line in enumerate(open(ROOT+'/content/kho/1-tu-vung.txt', encoding='utf8'), 1):
    line = line.strip()
    if line.startswith('#'):
        tr, ic, vi, en = opts(line[1:]); bank.append(dict(tr=tr, ic=ic, vi=vi, en=en, w=[]))
    elif line:
        for x in line.split(';'):
            w, vi, c = x.split('=')
            if w in ws or w in nth: warn.append(f'kho: "{w}" đã có, bỏ qua'); continue
            nth[w] = 1
            try: bank[-1]['w'].append([w, vi, c, '', ipa(w), form(w, c)])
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
print('\n'.join(['LỖI '+e for e in errs]+['Lưu ý '+w for w in warn]))
if errs: sys.exit(1)
open(ROOT+'/www/content.js', 'w', encoding='utf8').write('/* Tự sinh bởi scripts/build_content.py. Sửa ở content/*.txt */\nvar UNITS='+json.dumps(units, ensure_ascii=False, separators=(',', ':'))+';\n')
J = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
open(ROOT+'/www/bank.js', 'w', encoding='utf8').write('/* Tự sinh từ content/kho */\nvar BANK='+J(bank)+',REPLY='+J(reply)+',ESSAY='+J(essay)+';\n')
print(len(bank), 'chủ đề,', sum(len(b['w']) for b in bank), 'từ kho,', len(reply), 'cặp phản xạ,', len(essay), 'đề viết')
print(len(units), 'bài,', sum(len(u['v']) for u in units), 'từ,', sum(len(u['d']['t']) for u in units), 'lượt hội thoại')
