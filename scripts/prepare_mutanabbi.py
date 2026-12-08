#!/usr/bin/env python3
"""
يستخرج «ديوان المتنبي» من «شرح ديوان المتنبي» للواحدي (المكتبة الشاملة عبر OpenITI):
تؤخذ الأبيات (السطر الذي فيه «صدر ... عجز») ومقدّمات القصائد («وقال يمدح…»)، ويُترك الشرح كله.

- مقدمة القصيدة قد تأتي فقرة مستقلة أو في آخر فقرة الشرح التي قبلها، فتؤخذ من آخرها بنمط محافظ.
- تُقسّم القصائد على أربعة أقسام بحسب مراحل حياة الشاعر.
- يُعرض كل بيت صدراً وعجزاً في سطرين، والقصيدة كتل من 8 أبيات على الأكثر.

الاستخدام: python3 scripts/prepare_mutanabbi.py <wahidi-openiti-file> <out.json>
"""
import json, re, sys
src=open(sys.argv[1],encoding='utf-8').read().split('#META#Header#End#',1)[1]
paras=[];cur=None
for line in src.split('\n'):
    if line.startswith('### '): 
        if cur: paras.append(cur); cur=None
        continue
    if re.match(r'^# PageV\d+P\d+\s*$',line): continue
    if line.startswith('# '):
        if cur: paras.append(cur)
        cur=line[2:]
    elif line.startswith('~~') and cur is not None: cur+=' '+line[2:]
if cur: paras.append(cur)
def cl(p):
    p=re.sub(r'\bPageV\d+P\d+\b',' ',p); p=re.sub(r'\s*\bms\d+\b\s*',' ',p).replace('‏','')
    return re.sub(r'\s+',' ',p).strip()
paras=[cl(p) for p in paras if cl(p)]
V=re.compile(r'^([^.]{4,90}?) \.\.\. ([^.]{4,90})$')
items=[]
for i,p in enumerate(paras):
    m=V.match(p)
    items.append(('v',m.group(1).strip(),m.group(2).strip()) if m else ('t',p,None))
first=next(k for k,x in enumerate(items) if 'فمن أول قوله في الصبا' in x[1])
RUB=re.compile(r'(?:^|(?<=[ .:]))((?:و?قال (?:أيضا|في|يمدح|يرثي|يهجو|يصف|يذكر|يعزي|يعاتب|يودع|يشكر|يتشوق|يفتخر|يجيب|مجيبا|ارتجالا|لما|وقد|وهو|لسيف|لكافور|لأبي|لابن|على|عند|حين|بعد|عن|فيه|فيها|له|أبو الطيب)|وكتب (?:إليه|إلى)|وسأله|وسألوه|وأنشده|وأنفذ|ودخل|ولما (?:انصرف|دخل|قدم|سار|نزل|رحل|أنشد|بلغه|توفي|مات)|وعاتبه|وأمره|وأهدى|وأهدي|وجرى|وزاره |وأتاه |وجاءه |ورثى |وهجا |ومدح )(?:(?!يقول|يريد|يعني|معناه|،|الله تعالى| أي ).){4,260})$')
poems=[]; cur=None
for k in range(first,len(items)):
    x=items[k]
    if x[0]=='v':
        if cur is None: cur={'rub':'','v':[]}; poems.append(cur)
        cur['v'].append((x[1],x[2])); continue
    nxt=items[k+1] if k+1<len(items) else None
    if not nxt or nxt[0]!='v': continue
    t=x[1]
    if k==first: rub='فمن أول قوله في الصبا'
    else:
        m=RUB.search(t)
        rub=m.group(1).strip() if m and not re.search(r'فورجة|ابن جني|ابن جنى|أبو الفتح|العروضي|في جوزه',m.group(1)) and (m.start(1)==0 or len(t)-m.start(1)<300) else None
        if rub and re.match(r'^و?قال:?$',rub): rub=None
    if rub:
        cur={'rub':rub.rstrip(':').strip(),'v':[]}; poems.append(cur)

def idx(key):
    return next(i for i, p in enumerate(poems) if key in p['rub'])
parts = [("الصبا والتنقّل في الشام", 0), ("في حلب: أبو العشائر وسيف الدولة", idx('أبا العشائر')),
         ("في مصر: كافور", idx('كافورا')), ("العراق وفارس: ابن العميد وعضد الدولة", idx('بعد خروجه من مدينة السلام'))]
secs = []
for n, (title, start) in enumerate(parts):
    end = parts[n + 1][1] if n + 1 < len(parts) else len(poems)
    out = []
    for p in poems[start:end]:
        if p['rub']:
            out.append(p['rub'])
        vs = p['v']
        for k in range(0, len(vs), 8):
            out.append("\n".join(f"{a}\n{b}" for a, b in vs[k:k + 8]))
    secs.append({"title": title, "paras": out})
json.dump(secs, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(poems), "قصيدة،", sum(len(p['v']) for p in poems), "بيتاً،", [len(s['paras']) for s in secs])
