#!/usr/bin/env python3
"""Сборка архивов Orioks Plus: Chrome (папка orioks-plus внутри), Firefox (manifest.json в корне), исходный код."""
import json, shutil, zipfile, pathlib

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'orioks-plus'
FF = ROOT / 'dist-firefox'
manifest = json.loads((SRC / 'manifest.json').read_text(encoding='utf-8'))
version = manifest['version']
files = sorted(p for p in SRC.rglob('*') if p.is_file() and not p.name.startswith('.'))

chrome_zip = ROOT / f'orioks-plus-{version}.zip'
with zipfile.ZipFile(chrome_zip, 'w', zipfile.ZIP_DEFLATED) as z:
    for p in files:
        z.write(p, pathlib.Path('orioks-plus') / p.relative_to(SRC))

shutil.rmtree(FF, ignore_errors=True)
shutil.copytree(SRC, FF)
manifest['browser_specific_settings'] = {'gecko': {
    'id': 'orioks-plus@orioks-plus.local',
    'strict_min_version': '142.0',
    # Расширение никуда не отправляет данные о пользователе.
    'data_collection_permissions': {'required': ['none']},
}}
(FF / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
firefox_zip = ROOT / f'orioks-plus-{version}-firefox.zip'
with zipfile.ZipFile(firefox_zip, 'w', zipfile.ZIP_DEFLATED) as z:
    for p in sorted(p for p in FF.rglob('*') if p.is_file()):
        z.write(p, p.relative_to(FF))
source_zip = ROOT / f'orioks-plus-{version}-source.zip'
# Тесты перечислены явно, чтобы в архив не попали локальные данные для проверок.
extra = ['README.md', 'build.py'] + [f'tests/{name}' for name in ('unit.js', 'index.test.js', 'files.test.js', 'news.test.js', 'teachers.test.js', 'study.test.js', 'resources.test.js', 'ffshim.test.js', 'data.json')]
with zipfile.ZipFile(source_zip, 'w', zipfile.ZIP_DEFLATED) as z:
    top = pathlib.Path(f'orioks-plus-{version}-source')
    for name in extra:
        z.write(ROOT / name, top / name)
    for p in files:
        z.write(p, top / 'orioks-plus' / p.relative_to(SRC))
print(chrome_zip, firefox_zip, source_zip, sep='\n')
