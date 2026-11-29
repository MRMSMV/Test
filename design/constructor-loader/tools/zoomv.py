import json,sys,subprocess
S='/tmp/claude-0/-home-user/73383949-84a5-53b7-b021-72b824d68a79/scratchpad'
C=json.load(open(S+'/clean.json'));cx,cy,w,h=C['sprites']['main']['crop'];tag=sys.argv[1]
# regions (texture-crop coords): C bowl, top swash of Sky, long underline, S, d stem, y
R=[(0,120,300,420),(560,0,1000,220),(150,380,700,546),(600,150,820,470)]
for k,(x0,y0,x1,y1) in enumerate(R):
    sc=4;svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{(x1-x0)*sc}" height="{(y1-y0)*sc}" viewBox="{x0} {y0} {x1-x0} {y1-y0}"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="#2b2c2f"/><path fill-rule="evenodd" fill="#f3bdbb" d="{C["vec"]["main"].get("pink","")}"/><path fill-rule="evenodd" fill="#a2dacd" d="{C["vec"]["main"].get("mint","")}"/></svg>'
    open(f'{S}/z{k}.svg','w').write(svg)
    subprocess.run(['node',S+'/svgshot2.js',f'{S}/z{k}.svg',f'{S}/z{tag}{k}.png',str((x1-x0)*sc),str((y1-y0)*sc)],check=True)
