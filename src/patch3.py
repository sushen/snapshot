p='/workspace/sthirchitro-book/src/template.html'
s=open(p,encoding='utf8').read()
def rep(a,b):
    global s
    assert a in s, a[:90]
    s=s.replace(a,b,1)

rep('.contents ol{list-style:none;margin:0;padding:0 6px 0 0;columns:2;column-gap:26px;overflow:auto;flex:1;min-height:0;scrollbar-width:thin}',
    '.contents ol{list-style:none;margin:0;padding:0 8px 0 0;display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;grid-template-rows:repeat(34,auto);column-gap:26px;align-content:start;overflow:auto;flex:1;min-height:0;scrollbar-width:thin}')
rep('.contents li button{display:flex;gap:8px;width:100%;text-align:left;padding:3px 2px;font:14px/1.4 var(--serif);align-items:baseline}',
    '.contents li button{display:flex;gap:6px;width:100%;text-align:left;padding:1px 2px;font:12.5px/1.35 var(--serif);align-items:baseline}')

rep('.poem-text.prose{text-align:left}',
    '.poem-text.prose{text-align:left}\n.poem-text.cols{columns:2;column-gap:26px;width:100%;text-align:left;column-rule:1px solid var(--rule)}\n.poem-text.cols .ln{break-inside:avoid}\n.poem-text.cols .ln.sig{padding-right:0}')

rep("""  var longest = lines.reduce(function(m,l){ return Math.max(m, l.length); }, 0);""",
    """  var longest = lines.reduce(function(m,l){ return Math.max(m, l.length); }, 0);
  var cols = lines.length > 24;""")
rep("""<div class="poem-text' + (longest > 60 ? " prose" : "") + '">""",
    """<div class="poem-text' + (longest > 60 ? " prose" : "") + (cols ? " cols" : "") + '">""")
open(p,'w',encoding='utf8').write(s)
print('patched3')
