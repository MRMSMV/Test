# Собирает index.html из src/template.html, подставляя снимки сцены и логотип (base64).
import pathlib
root=pathlib.Path(__file__).resolve().parent.parent
t=(root/'src'/'template.html').read_text(encoding='utf-8')
for key,f in [('__SCENE_PHONE__','scene3-phone.b64'),('__SCENE_DESK__','scene3-desk.b64'),('__EMPTY_PHONE__','empty3-phone.b64'),('__EMPTY_DESK__','empty3-desk.b64'),('__LOGO__','logo.b64')]:
    t=t.replace(key,(root/'src'/f).read_text().strip())
(root/'index.html').write_text(t,encoding='utf-8');print('index.html',len(t)//1024,'KB')
