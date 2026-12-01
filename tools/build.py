#!/usr/bin/env python3
"""Сборка конструктора из src/ в один HTML.

  python3 tools/build.py OUT.html            собрать
  python3 tools/build.py OUT.html --check REF  собрать и сверить побайтно с REF

Шаблон src/index.template.html: строка-целиком «@@INCLUDE путь@@» заменяется
содержимым src/путь; «@@ASSET_B64 имя@@» внутри файла — base64 из src/assets/имя;
«@@ASSET_URL имя@@» — ссылка ./assets/имя-ХЭШ.расш: файл кладётся рядом в assets/ с хэшем содержимого
в имени (с v65.1 — модели цифр и текстуры комнаты: не качаются заново при каждой новой версии).
Зависимостей нет, только стандартный Python 3.
"""
import base64, hashlib, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
INC = re.compile(r'^@@INCLUDE (.+)@@$')
ASSET = re.compile(r'@@ASSET_B64 ([A-Za-z0-9._-]+)@@')
ASSET_URL = re.compile(r'@@ASSET_URL ([A-Za-z0-9._-]+)@@')
OUT_ASSETS = ROOT / 'assets'
written = []

def asset_url(m):
    src = SRC / 'assets' / m.group(1)
    data = src.read_bytes()
    name = f'{src.stem}-{hashlib.sha256(data).hexdigest()[:12]}{src.suffix}'
    dst = OUT_ASSETS / name
    if dst.exists():
        if dst.read_bytes() != data:
            raise SystemExit('assets/' + name + ' не совпадает с src/assets/' + m.group(1))
    else:
        OUT_ASSETS.mkdir(exist_ok=True); dst.write_bytes(data)
    written.append(name)
    return './assets/' + name

def asset(m):
    return base64.b64encode((SRC / 'assets' / m.group(1)).read_bytes()).decode()

def build():
    out = []
    for line in (SRC / 'index.template.html').read_text(encoding='utf-8').split('\n'):
        m = INC.match(line)
        if m:
            text = (SRC / m.group(1)).read_text(encoding='utf-8')
            out.append(ASSET_URL.sub(asset_url, ASSET.sub(asset, text)))
        else:
            out.append(line)
    return '\n'.join(out).encode('utf-8')

def main():
    args = sys.argv[1:]
    if not args:
        raise SystemExit(__doc__)
    data = build()
    pathlib.Path(args[0]).write_bytes(data)
    digest = hashlib.sha256(data).hexdigest()
    print(f'{args[0]}: {len(data)} байт, sha256 {digest}')
    if written: print('ресурсы рядом:', ', '.join('assets/' + n for n in written))
    # проверка синтаксиса модуля (нужен node): битая сборка не должна уйти дальше
    try:
        import subprocess, tempfile
        text = data.decode('utf-8'); i = text.index('<script type="module">') + len('<script type="module">'); j = text.index('</script>', i)
        code = re.sub(r"'[A-Za-z0-9+/=]{2000,}'", "''", text[i:j])
        with tempfile.NamedTemporaryFile('w', suffix='.mjs', delete=False, encoding='utf-8') as f: f.write(code)
        r = subprocess.run(['node', '--check', f.name], capture_output=True, text=True)
        if r.returncode != 0:
            raise SystemExit('ОШИБКА СИНТАКСИСА в модуле:\n' + r.stderr[:800])
        print('Синтаксис модуля в порядке')
    except FileNotFoundError:
        print('node не найден — синтаксис не проверен')
    if '--check' in args:
        ref = pathlib.Path(args[args.index('--check') + 1]).read_bytes()
        if ref != data:
            raise SystemExit('НЕ СОВПАДАЕТ с ' + args[args.index('--check') + 1])
        print('Совпадает побайтно с', args[args.index('--check') + 1])

if __name__ == '__main__':
    main()
