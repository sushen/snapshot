p='/workspace/sthirchitro-book/src/template.html'
s=open(p,encoding='utf8').read()
def rep(a,b):
    global s
    assert a in s, a[:90]
    s=s.replace(a,b,1)

# CSS columns lose the first lines when printed in headless Chrome; use two explicit halves instead
rep('.poem-text.cols{columns:2;column-gap:26px;width:100%;text-align:left;column-rule:1px solid var(--rule)}',
    '.poem-text.cols{display:flex;gap:26px;width:100%;text-align:left;align-items:flex-start}\n.poem-text.cols .col{flex:1 1 0;min-width:0}\n.poem-text.cols .col+.col{border-left:1px solid var(--rule);padding-left:26px;margin-left:-13px}\n.poem-text.cols .col:first-child{padding-right:13px}')
rep('.poem-text.cols .ln{break-inside:avoid}\n', '')

rep("""  var html = lines.map(function(l){""", """  function lineHtml(l){
    if (!l.trim()) return '<div class="ln blank"></div>';
    var cls = "ln";
    if (isSig(l)) cls += " sig";
    else if (/^\s*#/.test(l)) cls += " tag";
    return '<div class="' + cls + '">' + esc(l) + '</div>';
  }
  var html = lines.map(lineHtml).join("");
  if (cols){
    // split into two halves at a blank line near the middle when possible
    var best = Math.ceil(lines.length / 2), bestScore = 1e9;
    for (var k = Math.floor(lines.length * 0.35); k <= Math.ceil(lines.length * 0.65); k++){
      var score = Math.abs(k - lines.length / 2) - ((k > 0 && !lines[k - 1].trim()) ? 3 : 0) - ((k < lines.length && !lines[k].trim()) ? 2 : 0);
      if (score < bestScore){ bestScore = score; best = k; }
    }
    var a = lines.slice(0, best), b = lines.slice(best);
    while (a.length && !a[a.length - 1].trim()) a.pop();
    while (b.length && !b[0].trim()) b.shift();
    html = '<div class="col">' + a.map(lineHtml).join("") + '</div><div class="col">' + b.map(lineHtml).join("") + '</div>';
  }
  var _unused = [].map(function(l){""")
open(p,'w',encoding='utf8').write(s)
print('patched5')
