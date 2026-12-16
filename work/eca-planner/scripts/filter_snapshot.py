"""Clean the bundled backup list (app/src/data/feed-snapshot.json) the way the plugin cleans the live feed.

Drops internal rows (staff duties, pastoral meetings, rainy-day cover) and the sheet row number, with the
same rules as hs_eca_planner_is_internal_row() in the plugin (Nick's 0.3.1, firedev/headstart-wp deeda1a).
Without this, every build of the plugin would put those rows back into the bundled list.

    python3 -I scripts/filter_snapshot.py app/src/data/feed-snapshot.json
    python3 -I scripts/filter_snapshot.py --test
"""
import json, re, sys

SECTION_RE = re.compile(r'rainy day|staff dut|for parents|leadership', re.I)
TITLE_RE = re.compile(r'leadership|\blead\b|meeting|monitoring', re.I)
MONITORING_RE = re.compile(r'^eca monitoring', re.I)


def is_internal(row):
    kind = str(row.get('type') or '')
    section = str(row.get('section') or '')
    title = str(row.get('title') or '')
    return ('duty' in kind.lower()
            or bool(SECTION_RE.search(section))
            or bool(TITLE_RE.search(title))
            or bool(MONITORING_RE.search(section)))


def clean(data):
    dropped = 0
    for campus in ('chaofah', 'cherngtalay'):
        rows = []
        for row in data['campuses'][campus]['rows']:
            if not isinstance(row, dict) or is_internal(row):
                dropped += 1
                continue
            row = {k: v for k, v in row.items() if k != 'row'}
            rows.append(row)
        data['campuses'][campus]['rows'] = rows
    return data, dropped


def self_test():
    keep = {'row': 2, 'title': 'Football', 'section': 'Sport', 'type': 'Included'}
    cases = [
        {'title': 'Gate', 'section': 'Sport', 'type': 'Staff Duty'},
        {'title': 'Cover', 'section': 'Rainy Day plan', 'type': ''},
        {'title': 'Desk', 'section': 'Staff duties', 'type': ''},
        {'title': 'Talk', 'section': 'For Parents', 'type': ''},
        {'title': 'X', 'section': 'Leadership', 'type': ''},
        {'title': 'Team leadership', 'section': 'Sport', 'type': ''},
        {'title': 'Year lead check', 'section': 'Sport', 'type': ''},
        {'title': 'Pastoral meeting', 'section': 'Sport', 'type': ''},
        {'title': 'Monitoring', 'section': 'Sport', 'type': ''},
        {'title': 'Y', 'section': 'ECA Monitoring', 'type': ''},
    ]
    data = {'campuses': {'chaofah': {'rows': [dict(keep)] + cases}, 'cherngtalay': {'rows': [dict(keep), 'junk']}}}
    out, dropped = clean(data)
    assert dropped == len(cases) + 1, dropped
    for campus in ('chaofah', 'cherngtalay'):
        assert out['campuses'][campus]['rows'] == [{'title': 'Football', 'section': 'Sport', 'type': 'Included'}], out
    assert not is_internal({'title': 'Singing club', 'section': 'Music', 'type': ''})
    print('filter_snapshot: self-test passed')


if __name__ == '__main__':
    if sys.argv[1:] == ['--test']:
        self_test(); sys.exit(0)
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    path = sys.argv[1]
    with open(path) as f:
        data = json.load(f)
    data, dropped = clean(data)
    with open(path, 'w') as f:
        json.dump(data, f, ensure_ascii=False)
    counts = {c: len(data['campuses'][c]['rows']) for c in ('chaofah', 'cherngtalay')}
    print(f'filter_snapshot: dropped {dropped} rows; kept {counts}')
