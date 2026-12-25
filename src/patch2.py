p='/workspace/sthirchitro-book/src/template.html'
s=open(p,encoding='utf8').read()
def rep(a,b,count=1):
    global s
    assert a in s, a[:80]
    s=s.replace(a,b,count)

# contents list must be allowed to shrink so it scrolls
rep('.contents ol{list-style:none;margin:0;padding:0 6px 0 0;columns:2;column-gap:26px;overflow:auto;flex:1;scrollbar-width:thin}',
    '.contents ol{list-style:none;margin:0;padding:0 6px 0 0;columns:2;column-gap:26px;overflow:auto;flex:1;min-height:0;scrollbar-width:thin}')
rep('.contents li button{display:flex;gap:8px;width:100%;text-align:left;padding:4px 2px;font:15px/1.45 var(--serif);align-items:baseline}',
    '.contents li button{display:flex;gap:8px;width:100%;text-align:left;padding:3px 2px;font:14px/1.4 var(--serif);align-items:baseline}')

# long titles (a whole prose paragraph used as the heading)
rep('.poem-date{font-size:14px;color:var(--muted)}',
    '.poem-date{font-size:14px;color:var(--muted)}\n.poem-title.long{font-size:calc(21px*var(--scale));line-height:1.5}\n.poem-title.xlong{font-size:calc(17px*var(--scale));line-height:1.5;text-align:left}\n.poem-page.dense .poem-orn{margin-top:6px}\n.poem-page.dense .poem-title{margin-top:4px}')

# captions: clamp very long titles
rep('.caption .bn{font:500 18px/1.45 var(--serif);color:var(--ink)}',
    '.caption .bn{font:500 18px/1.45 var(--serif);color:var(--ink);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}\n.caption .bn.long{font-size:14px;line-height:1.45;-webkit-line-clamp:4}')

# poem text line height can be tightened for dense poems
rep('.poem-text{font:calc(20px*var(--scale))/1.85 var(--serif);text-align:center;max-width:100%;--fit:1}',
    '.poem-text{font:calc(20px*var(--scale))/1.85 var(--serif);text-align:center;max-width:100%;--fit:1;--lh:1.85}\n.poem-text .ln{line-height:var(--lh)}')

# JS: title classes
rep("""    '<h2 class="poem-title">' + esc(pm.title) + '</h2>' + date +""",
    """    '<h2 class="poem-title' + (pm.title.length > 160 ? ' xlong' : pm.title.length > 60 ? ' long' : '') + '">' + esc(pm.title) + '</h2>' + date +""")
rep("""  p.innerHTML = '<div class="poem-page">' +""",
    """  p.innerHTML = '<div class="poem-page' + (lines.length > 22 ? ' dense' : '') + '">' +""")
rep("""'<div class="caption"><div class="bn">চিত্র ' + bn(pm.n) + ' — ' + esc(pm.title) + '</div>' +""",
    """'<div class="caption"><div class="bn' + (pm.title.length > 60 ? ' long' : '') + '">চিত্র ' + bn(pm.n) + ' — ' + esc(pm.title) + '</div>' +""")

# fit: also tighten line-height, allow smaller sizes, and shrink the header for dense poems
old_start = s.index('function fitPoems(root){')
old_end = s.index('/* ---------- render ---------- */')
s = s[:old_start] + '''function fitPoems(root){
  root.querySelectorAll(".poem-body").forEach(function(body){
    var t = body.querySelector(".poem-text");
    if (!t) return;
    var page = body.closest(".poem-page");
    t.style.setProperty("--fit", 1);
    t.style.setProperty("--lh", 1.85);
    if (page){ page.style.paddingTop = ""; page.style.paddingBottom = ""; }
    if (body.clientHeight === 0) return;
    function over(){ return t.scrollHeight > body.clientHeight + 1 || t.scrollWidth > body.clientWidth + 1; }
    var fit = 1, lh = 1.85, guard = 0;
    while (over() && lh > 1.45 && guard < 20){ lh -= 0.08; guard++; t.style.setProperty("--lh", lh.toFixed(2)); }
    while (over() && fit > 0.3 && guard < 120){ fit -= 0.02; guard++; t.style.setProperty("--fit", fit.toFixed(3)); }
    if (over() && page){ page.style.paddingTop = "26px"; page.style.paddingBottom = "18px"; }
    while (over() && fit > 0.26 && guard < 160){ fit -= 0.02; guard++; t.style.setProperty("--fit", fit.toFixed(3)); }
  });
}

''' + s[old_end:]
open(p,'w',encoding='utf8').write(s)
print('patched2')
