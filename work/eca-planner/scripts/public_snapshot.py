"""Make the slim, public data snapshot that ships inside the WordPress plugin.

Only fields the planner shows to parents. Left out on purpose: staff names (teacher / assistants),
Engage status, sheet row numbers, accounting/type labels, notes and the converter's data-quality report.

    python3 -I scripts/public_snapshot.py app/src/data/hof.generated.json app/src/data/public.generated.json [--include-drafts]
"""
import json, sys

KEEP = ['key', 'campus', 'title', 'section', 'kind', 'quotaBased', 'location', 'capacityMin', 'capacityMax',
        'grades', 'sessions', 'offCampus', 'invitationOnly', 'provider', 'terms', 'description']


def main(src, out, include_drafts):
    data = json.load(open(src, encoding='utf-8'))
    acts, dropped = [], {}
    for a in data['activities']:
        if not include_drafts and a.get('status') == 'Draft':
            dropped['Draft'] = dropped.get('Draft', 0) + 1
            continue
        acts.append({k: a.get(k) for k in KEEP})
    meta = {
        'generatedAt': data['meta']['generatedAt'],
        'campuses': {c: {'freeHeadStartEcas': v.get('freeHeadStartEcas')} for c, v in data['meta']['campuses'].items()},
    }
    with open(out, 'w', encoding='utf-8') as f:
        json.dump({'meta': meta, 'activities': acts}, f, ensure_ascii=False, separators=(',', ':'))
    print(json.dumps({'activities': len(acts), 'dropped': dropped}))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], '--include-drafts' in sys.argv[3:])
