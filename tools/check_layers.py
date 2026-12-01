#!/usr/bin/env python3
"""Проверка слоёв: движок (src/app/engine) и ядро (src/app/core) не трогают интерфейс.

Запрещено: обращения к элементам страницы (el(...), getElementById, querySelector),
вызовы функций интерфейса (msg, renderControls, renderBalloonEditor, metrics,
updateTopRibbonHint, renderRibbonStyleControls), confirm/alert.
Разрешено: document.createElement('canvas') и document.hidden — это инфраструктура рендера.
Исключение: core/init.js — точка запуска, связывает интерфейс и движок.
"""
import pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'app'
BAD = re.compile(r"\bel\(|getElementById|querySelector|\bmsg\(|\brenderControls\b|\brenderBalloonEditor\b|\bmetrics\(\)|\bupdateTopRibbonHint\b|\brenderRibbonStyleControls\b|\bconfirm\(|\balert\(|document\.(?!createElement\('canvas'\)|hidden)")
EXCEPT = {'core/init.js'}
bad = 0
for layer in ('engine', 'core'):
    for f in sorted((ROOT / layer).rglob('*.js')):
        rel = f.relative_to(ROOT).as_posix()
        if rel in EXCEPT:
            continue
        for n, line in enumerate(f.read_text(encoding='utf-8').split('\n'), 1):
            for m in BAD.finditer(line):
                bad += 1
                print(f'{rel}:{n}: {line[max(0, m.start() - 40):m.end() + 40]}')
print('нарушений:', bad)
sys.exit(1 if bad else 0)
