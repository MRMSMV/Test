#!/usr/bin/env python3
"""Сборка конструктора из src/ в один HTML.

  python3 tools/build.py OUT.html            собрать
  python3 tools/build.py OUT.html --check REF  собрать и сверить побайтно с REF

Шаблон src/index.template.html: строка-целиком «@@INCLUDE путь@@» заменяется
содержимым src/путь; «@@ASSET_B64 имя@@» внутри файла — base64 из src/assets/имя.
Зависимостей нет, только стандартный Python 3.
"""
import base64, hashlib, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
INC = re.compile(r'^@@INCLUDE (.+)@@$')
ASSET = re.compile(r'@@ASSET_B64 ([A-Za-z0-9._-]+)@@')

def asset(m):
    return base64.b64encode((SRC / 'assets' / m.group(1)).read_bytes()).decode()

def build():
    out = []
    for line in (SRC / 'index.template.html').read_text(encoding='utf-8').split('\n'):
        m = INC.match(line)
        if m:
            text = (SRC / m.group(1)).read_text(encoding='utf-8')
            out.append(ASSET.sub(asset, text))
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
    if '--check' in args:
        ref = pathlib.Path(args[args.index('--check') + 1]).read_bytes()
        if ref != data:
            raise SystemExit('НЕ СОВПАДАЕТ с ' + args[args.index('--check') + 1])
        print('Совпадает побайтно с', args[args.index('--check') + 1])

if __name__ == '__main__':
    main()
