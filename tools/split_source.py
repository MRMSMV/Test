#!/usr/bin/env python3
"""Одноразовое разрезание монолита (main v56) на исходники src/ (v54-шаг 1).

Ничего не меняет в тексте: каждая строка исходного HTML попадает ровно в один
файл. Три больших base64-ресурса выносятся в двоичные файлы src/assets/.
Проверка — tools/build.py должен собрать файл, побайтно равный исходнику.

Запуск: python3 tools/split_main-v56.py candysky-rapier-lab-1-main-v56-fountain-bases.html
"""
import base64, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'

src_html = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')
lines = src_html.split('\n')
n = len(lines)

def line_of(prefix):
    for i, l in enumerate(lines):
        if l.startswith(prefix):
            return i + 1
    raise SystemExit('не найдено: ' + prefix)

# --- ресурсы: точная строка base64 -> двоичный файл ---
ASSETS = [
    ('digits.bin', "const bytes=Uint8Array.from(atob('", "'"),
    ('room-walls.webp', "const ROOM_WALL_PANORAMA='data:image/webp;base64,", "'"),
    ('room-floor.webp', "const ROOM_FLOOR_IMAGE='data:image/webp;base64,", "'"),
]
asset_text = {}
for name, before, after in ASSETS:
    i = src_html.index(before) + len(before)
    j = src_html.index(after, i)
    b64 = src_html[i:j]
    raw = base64.b64decode(b64)
    assert base64.b64encode(raw).decode() == b64, name
    asset_text[b64] = name
    (SRC / 'assets').mkdir(parents=True, exist_ok=True)
    (SRC / 'assets' / name).write_bytes(raw)

# --- разметка страницы ---
style1_open, style1_close = 8, line_of('</style>')
style2_open = style1_close + 1
style2_close = next(i + 1 for i in range(style2_open, n) if lines[i] == '</style>')
body_open = line_of('<body>')
script_open = line_of('<script type="module">')
script_close = line_of('</script>')

# --- код: файл -> первая строка (по порядку, до следующего) ---
JS = [
    ('core/boot.js', script_open + 1),
    ('core/constants.js', line_of('const WEIGHT_BODY_Y=')),
    ('engine/foil-shapes.js', line_of('// Test products:')),
    ('ui/editor-colors.js', line_of('function updateEditorColors(')),
    ('engine/digits.js', line_of('// Frozen user-approved visual references.')),
    ('engine/data/sempertex-data.js', line_of('const SEMPERTEX_DATA=')),
    ('engine/latex.js', line_of('const sempertexCache=')),
    ('ui/balloon-editor.js', line_of('function productLabelBase(')),
    ('engine/foil-fit.js', line_of('function fitFoilReplacement(')),
    ('engine/replace-product.js', line_of('async function replaceBalloonProduct(')),
    ('ui/balloon-editor-setup.js', line_of('function setupBalloonEditor(')),
    ('engine/loose.js', line_of('function looseMaxLength(')),
    ('ui/loose-buttons.js', line_of('function setupLooseButtons(')),
    ('engine/ribbon-style.js', line_of('const RIBBON_STYLES=')),
    ('engine/fountain-layout.js', line_of('const PRESETS=')),
    ('core/state.js', line_of('const el=id=>') - 1),
    ('engine/latex-geometry.js', line_of('function profileRadius(')),
    ('engine/room.js', line_of('const ROOM_WALL_PANORAMA=') - 1),
    ('engine/scene.js', line_of('function createScene(')),
    ('engine/fountain.js', line_of('function newRibbonData(')),
    ('engine/balloon.js', line_of('function createBalloonPhysics(')),
    ('engine/weight.js', line_of('// Approved silver foil wrapper')),
    ('engine/ribbon-sim.js', line_of('function initializeRibbon(')),
    ('engine/sync-select.js', line_of('function syncBalloon(')),
    ('engine/step.js', line_of('function applyForces(')),
    ('ui/metrics-camera-panel.js', line_of('function metrics(')),
    ('ui/input.js', line_of('function pointerNdc(')),
    ('core/loop-buttons.js', line_of('function animate(')),
    ('core/draft.js', line_of('async function readPreviousDraft(')),
    ('core/init.js', line_of('async function initialize(')),
]
starts = [s for _, s in JS] + [script_close]
assert starts == sorted(starts) and len(set(starts)) == len(starts), starts

def put(rel, a, b):
    """Строки a..b (1-based, включительно) -> файл без завершающего \\n."""
    text = '\n'.join(lines[a - 1:b])
    for b64, name in asset_text.items():
        text = text.replace(b64, '@@ASSET_B64 ' + name + '@@')
    p = SRC / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding='utf-8')
    return '@@INCLUDE ' + rel + '@@'

tpl = []
tpl += lines[0:style1_open]                                    # до первого <style> включительно
tpl.append(put('styles/main.css', style1_open + 1, style1_close - 1))
tpl += lines[style1_close - 1:style2_open]                     # </style>\n<style>
tpl.append(put('styles/extra.css', style2_open + 1, style2_close - 1))
tpl += lines[style2_close - 1:body_open]                       # </style> ... <body>
tpl.append(put('ui/markup.html', body_open + 1, script_open - 1))
tpl.append(lines[script_open - 1])
order = []
for k, (rel, a) in enumerate(JS):
    b = starts[k + 1] - 1
    tpl.append(put('app/' + rel, a, b))
    order.append(rel)
tpl += lines[script_close - 1:]
(SRC / 'index.template.html').write_text('\n'.join(tpl), encoding='utf-8')
print('частей кода:', len(order))
