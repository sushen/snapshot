p='/workspace/sthirchitro-book/src/template.html'
s=open(p,encoding='utf8').read()
old='openDB(function(){ dbAll(function(){ buildToc(""); layout(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ fitPoems(document); }); }); });'
assert old in s
new='''buildToc(""); layout();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ fitPoems(document); });
  // saved preview paintings load afterwards (never block the first render)
  openDB(function(){ dbAll(function(){ if (Object.keys(userPaintings).length) render(0); }); });'''
s=s.replace(old,new)
open(p,'w',encoding='utf8').write(s)
print('patched')
