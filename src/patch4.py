p='/workspace/sthirchitro-book/src/template.html'
s=open(p,encoding='utf8').read()
def rep(a,b):
    global s
    assert a in s, a[:90]
    s=s.replace(a,b,1)

# print root measurable off-screen before printing
rep('#printRoot{display:none}', '#printRoot{display:none}\n#printRoot.measure{display:block;position:absolute;left:-20000px;top:0;width:148mm}')

# print overrides (placed after mobile rules so they win)
rep('/* ---------- print / PDF ---------- */', '''/* ---------- print / PDF ---------- */
@media print{
  #printRoot .cover{position:absolute!important;inset:0!important;min-height:0!important;border-radius:0}
  #printRoot .plate,#printRoot .poem-page,#printRoot .inner{position:absolute!important;inset:0!important}
  #printRoot .page{display:block!important}
  #printRoot .contents ol{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;grid-auto-flow:row!important;overflow:visible!important;column-gap:12px}
  #printRoot .contents li button{font-size:8.6px;line-height:1.3;padding:1px 1px;gap:4px}
  #printRoot .contents li .no{min-width:16px;font-size:7.5px}
  #printRoot .contents h2{font-size:26px}
  #printRoot .poem-body{overflow:hidden}
}''')

rep('''  fitPoems(root);
}
document.getElementById("printBtn")''', '''  root.classList.add("measure");
  fitPoems(root);
  root.classList.remove("measure");
}
document.getElementById("printBtn")''')
open(p,'w',encoding='utf8').write(s)
print('patched4')
