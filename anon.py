import json, pathlib

path = pathlib.Path('tests/data.json')
data = json.loads(path.read_text(encoding='utf-8'))
names = {}

def walk(item):
    if isinstance(item, dict):
        for key, value in item.items():
            if key in ('Teacher', 'TeacherFull') and isinstance(value, str) and value:
                item[key] = names.setdefault(value, f'Преподаватель {len(names) + 1}')
            else:
                walk(value)
    elif isinstance(item, list):
        for value in item:
            walk(value)

walk(data)
path.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
print('Заменено имён:', len(names))