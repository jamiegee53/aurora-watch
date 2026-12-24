import sys
s=open('src/v1.html').read()
css=open('src/simple_css.css').read(); simple=open('src/simple.html').read(); js=open('src/simple.js').read()
def rep(a,b,count=1):
    global s
    assert s.count(a)==count,(a[:60],s.count(a)); s=s.replace(a,b)
rep('</style>',css+'</style>')
rep('<title>Aurora watch, Adelaide</title>','<title>Aurora watch, Adelaide</title>\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Aurora">')
rep('<p>Turn a solar storm signal into odds, then into a decision about where to drive.</p>','<p>Can you see the southern lights from Adelaide tonight?</p>')
rep('<main><div class="wrap">\n','<main>\n'+simple+'<div id="detail" hidden><div class="wrap">\n<p id="back-row" style="margin:14px 0 0"><button class="ghost" id="to-simple" type="button">← Back to the simple view</button></p>\n')
rep('</div></main>\n<nav aria-label="Pages">','</div>\n<nav aria-label="Pages">')
rep('</nav>\n\n<script>','</nav>\n</div></main>\n\n<script>')
rep("out.push(readNoaa(f.name,JSON.parse(await f.text())))","{const j=JSON.parse(await f.text());window.__auroraIngest&&window.__auroraIngest(f.name,j);out.push(readNoaa(f.name,j))}")
rep('<p class="small mute">Understood:','<p class="small mute">Files loaded here also feed the simple view, so you can preview it inside Claude. Understood:')
rep('<script type="module">const h=self.claude?.hot',js+'<script type="module">const h=self.claude?.hot')
s=s.replace('A phone-sized aurora planning app for South Australia with three tabs','A phone-sized aurora app for South Australia. Its simple view gives one plain answer for tonight, the next three nights, clouds, Moon and where to go, with the reasoning behind small info buttons. A detailed view has three tabs')
open('index.html','w').write(s)
print(len(s))
