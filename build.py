#!/usr/bin/env python3
"""Assemble index.html from the _parts. Run: python3 build.py"""
import re, pathlib
R = pathlib.Path(__file__).parent
rd = lambda n: (R / n).read_text()

ko = rd('_materials_ko.html')
ko = re.sub(r'<article class="doc" id="doc-(\w+)"( hidden)?>', lambda m: f'<article class="doc" data-docid="{m[1]}" data-lang="ko"{m[2] or ""}>', ko)
ko = ko.replace('<div id="scripts"></div>', '<div class="scripts-box"></div>')
ko = ko.replace('<h2>자료실</h2>', '<h2 data-t="matTitle">자료실</h2>', 1)
ko = re.sub(r'<p class="muted small" style="margin-top:0">', '<p class="muted small" style="margin-top:0" data-t="matLead">', ko, 1)
for d, k in [('photo', 'mPhoto'), ('upload', 'mUpload'), ('tension', 'mTension'), ('dm', 'mDm'), ('links', 'mLinks')]:
    ko = re.sub(rf'(data-doc="{d}")>', rf'\1 data-t="{k}">', ko, 1)
i = ko.rindex('</section>')
materials = ko[:i] + rd('_materials_en.html') + '\n  ' + ko[i:]

extra_css = '''<style>
.topright{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end}
.langsw{display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden;background:var(--surface)}
.langsw button{appearance:none;border:0;background:none;padding:5px 11px;font:inherit;font-size:13px;color:var(--ink-2);cursor:pointer}
.langsw button[aria-pressed="true"]{background:var(--ink);color:#fff}
.signin{max-width:460px;margin:40px auto}
.signin h2{margin-top:0}
</style>'''

html = f'''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>TOMODACHI Mentor Board</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap">
{rd('_style_base.css')}
{rd('_style_extra.css')}
{extra_css}
</head>
<body>
{rd('_body.html')}
{materials}
</div>
<script src="config.js"></script>
<script>
{rd('_curr.js')}
{rd('_i18n.js')}
{rd('_scripts.js')}
</script>
<script type="module">
{rd('_app.js')}
</script>
</body>
</html>
'''
(R / 'index.html').write_text(html)
print('index.html', len(html), 'bytes')
