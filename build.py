#!/usr/bin/env python3
"""Assemble index.html from the _parts. Run: python3 build.py"""
import re, pathlib
R = pathlib.Path(__file__).parent
rd = lambda n: (R / n).read_text()

def articles(src, lang, keep):
    out = []
    for m in re.finditer(r'<article class="doc"[^>]*>.*?</article>', src, re.S):
        a = m.group(0)
        idm = re.search(r'id="doc-(\w+)"', a) or re.search(r'data-docid="(\w+)"', a)
        if not idm or idm.group(1) not in keep: continue
        a = re.sub(r'<article class="doc"[^>]*>', f'<article class="doc" data-docid="{idm.group(1)}" data-lang="{lang}" hidden>', a, 1)
        a = a.replace('<div id="scripts"></div>', '<div class="scripts-box"></div>')
        out.append('    ' + a)
    return '\n'.join(out)
KEEP = ['photo', 'upload', 'tension', 'dm', 'links']
def card(doc, icon, key, extra=''):
    return f'<button type="button" class="matcard{extra}" data-doc="{doc}"><span class="ic">{icon}</span><b data-t="{key}"></b><small data-t="{key}S"></small></button>'
home = f'''  <section id="tab-materials" hidden>
    <div id="mat-home">
      <h2 data-t="matTitle">자료실</h2>
      <p class="muted small" style="margin-top:0" data-t="matLead"></p>
      <div class="confid"><b data-t="confT"></b><span data-t="confB"></span></div>
      <div class="matsec"><h3 data-t="mBase"></h3><div id="files-list"></div>
        <form id="up-form" class="inline owner-only" hidden>
          <label class="f"><span data-t="upTitle"></span><input type="file" id="up-file" accept="application/pdf,image/*" required></label>
          <label class="f"><span data-t="upName"></span><input type="text" id="up-title" maxlength="120"></label>
          <button class="btn" type="submit" id="up-go" data-t="upGo"></button><span class="small muted" id="up-msg"></span>
        </form></div>
      <div class="matsec"><h3 data-t="mgPhoto"></h3><div class="matgrid">{card('photo','📸','mPhoto')}{card('edit','🎚️','mEdit')}{card('upload','📲','mUpload')}{card('reels','🎬','mReels')}</div></div>
      <div class="matsec"><h3 data-t="mgWork"></h3><div class="matgrid">{card('tension','✋','mTension')}{card('skin','🧴','mSkin')}{card('aftercare','💛','mAftercare')}</div></div>
      <div class="matsec"><h3 data-t="mgBiz"></h3><div class="matgrid">{card('dm','💬','mDm')}{card('consult','🤝','mConsult')}{card('booking','📅','mBooking')}{card('pricing','💲','mPricing')}</div></div>
      <div class="matsec owner-only" hidden><h3 data-t="mgMentor"></h3><div class="matgrid">{card('links','🗂️','mLinks')}</div></div>
    </div>
    <div id="mat-doc" hidden>
      <button class="btn" type="button" id="mat-back" data-t="matBack">← 자료실</button>
'''
materials = home + articles(rd('_materials_ko.html'), 'ko', KEEP) + '\n' + articles(rd('_materials_en.html'), 'en', KEEP) + '\n' + rd('_materials_new.html') + '\n    </div>\n  </section>\n'

extra_css = '''<style>
[hidden]{display:none!important}
.topright{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end}
.langsw{display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden;background:var(--surface)}
.langsw button{appearance:none;border:0;background:none;padding:5px 11px;font:inherit;font-size:13px;color:var(--ink-2);cursor:pointer}
.langsw button[aria-pressed="true"]{background:var(--ink);color:#fff}
.signin{max-width:460px;margin:40px auto}
.signin h2{margin-top:0}
.stackf{display:flex;flex-direction:column;gap:10px}
.stackf input{width:100%}
.or{display:flex;align-items:center;gap:10px;color:var(--muted);font-size:12px;margin:14px 0 10px}
.or::before,.or::after{content:"";flex:1;height:1px;background:var(--line)}
#signin-err{color:var(--bad);min-height:1em}
.feebox h3{margin-top:0}
.feerow{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:10px 0;border-top:1px solid var(--line)}
.feerow:first-of-type{border-top:0}
.feerow b{flex:1 1 100%;font-weight:600}
.feerow.paid{opacity:.65}
.mlist{display:flex;flex-direction:column}
.mrow{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line);font-size:14px}
.mrow:first-child{border-top:0}
.mrow .wk{font-weight:600;min-width:64px}
.mrow .dt{flex:1}
.mrow.past{color:var(--muted)}
.mrow.today{font-weight:600}
.matsec{margin-top:22px}
.matsec h3{font-size:13px;letter-spacing:.04em;color:var(--muted);margin:0 0 10px;font-weight:600}
.matgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.matcard{appearance:none;text-align:left;display:flex;flex-direction:column;gap:4px;padding:14px;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);cursor:pointer;font:inherit;color:inherit;min-height:96px}
.matcard:hover{border-color:var(--accent)}
.matcard .ic{font-size:22px}
.matcard b{font-size:14px;line-height:1.3}
.matcard small{font-size:12px;color:var(--muted);line-height:1.35}
.filerow{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);margin-bottom:8px}
.filerow .ic{font-size:22px}
.filerow .fn{flex:1;min-width:0}
.filerow .fn b{display:block;font-size:14px}
.filerow .fn small{color:var(--muted);font-size:12px;word-break:break-all}
a.btn{text-decoration:none;display:inline-flex;align-items:center}
#mat-back{margin-bottom:14px}
article.doc .eyebrow{font-size:11px;letter-spacing:.14em;color:var(--accent);font-weight:600;text-transform:uppercase}
.twolayer{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:14px 0}
.twolayer>div{background:var(--accent-soft);border-radius:var(--radius);padding:14px 16px}
.twolayer .n{display:block;font-size:12px;color:var(--accent);font-weight:700;letter-spacing:.08em}
.twolayer b{display:block;font-size:15px;margin:2px 0 4px}
.twolayer p{margin:0;font-size:14px;color:var(--ink-2)}
.callout{font-weight:700;font-size:16px;border-left:3px solid var(--accent);padding-left:12px}
.editdemo{display:grid;grid-template-columns:minmax(0,220px) minmax(0,1fr);gap:16px;align-items:center;background:var(--surface-2);border-radius:var(--radius);padding:14px;margin:10px 0}
@media (max-width:620px){.editdemo{grid-template-columns:1fr}.editdemo .ed-view{max-width:220px;margin:0 auto}}
.tsvg{display:block;width:100%;height:auto;border-radius:8px}
.ed-ctl{display:flex;flex-direction:column;gap:10px}
.ed-ctl label{display:flex;flex-direction:column;gap:2px;font-size:12.5px;color:var(--ink-2)}
.ed-ctl b{color:var(--ink)}
.ed-ctl input[type=range]{width:100%;accent-color:var(--accent)}
.ed-ctl .ed-reset{align-self:flex-start}
.feedgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;max-width:360px;margin:10px 0}
.feedgrid .ft{aspect-ratio:3/4;overflow:hidden}
.feedgrid .tsvg{border-radius:0;height:100%;object-fit:cover}
ol.steps{padding-left:20px;display:flex;flex-direction:column;gap:8px}
ol.steps b{display:inline-block;min-width:78px;color:var(--accent)}
.assign{background:var(--accent-soft);border-radius:var(--radius);padding:14px 16px;margin-top:18px}
.assign ol{padding-left:20px;margin:8px 0}
.assign p{margin:0;font-size:14px}
article.doc .script p{white-space:pre-wrap}
</style>'''

html = f'''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<title>TOMODACHI Mentor Board</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lexend+Zetta:wght@200;300;400&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<meta name="theme-color" content="#e3e4e8">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="icon" type="image/png" href="favicon-32.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Apprenticing">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
{rd('_style_neu.css')}
</head>
<body>
{rd('_body2.html')}
{materials}
</div>
<div id="scrim" hidden></div>
<section id="sheet" hidden role="dialog" aria-modal="true"><div id="sheet-body"></div></section>
<script src="config.js"></script>
<script>
{rd('_curr.js')}
{rd('_i18n.js')}
{rd('_i18n_extra.js')}
{rd('_scripts.js')}
</script>
<script type="module">
{rd('_app2.js')}
</script>
</body>
</html>
'''
(R / 'index.html').write_text(html)
print('index.html', len(html), 'bytes')
