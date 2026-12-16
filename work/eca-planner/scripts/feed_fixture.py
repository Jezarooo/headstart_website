"""Write local test copies of the two published tabs ("Website feed" and "Website settings") as CSV.

They follow the column contract in docs/feed-contract.md exactly, so the endpoint and the app can be built
and tested before the ECA team creates the real tabs. Input is the converter output (hof.generated.json).

    python3 -I scripts/feed_fixture.py app/src/data/hof.generated.json data/generated
"""
import csv, json, os, sys

FEED_HEADER = [
    'Campus', 'Unique Code', 'Programme', 'Section', 'Type', 'Engage Status', 'Day', 'Time', 'Location', 'Min-Max', 'Years',
    'T1 Sessions', 'T1 Fee per Session', 'T1 Admin Fee', 'T1 Total',
    'T2&3 Sessions', 'T2&3 Fee per Session', 'T2&3 Admin Fee', 'T2&3 Total',
    'Provider', 'Category', 'Description',
]
SETTINGS_HEADER = ['Campus', 'Term', 'Free HeadStart ECAs', 'Extra ECA Fee']
GRADE_TOKEN = {'preschool': 'PS', 'early-years': 'EY', 'reception': 'R', **{f'year-{n}': str(n) for n in range(1, 14)}}
DAY_LABEL = {'monday': 'Monday', 'tuesday': 'Tuesday', 'wednesday': 'Wednesday', 'thursday': 'Thursday', 'friday': 'Friday', 'saturday': 'Saturday'}
# Extra-ECA fees are not in the master sheet yet; these match the mockup and must be confirmed by the ECA team.
EXTRA_FEE = {('chaofah', 'T1'): '', ('chaofah', 'T2&3'): '6750', ('cherngtalay', 'T1'): '5000', ('cherngtalay', 'T2&3'): ''}


def n(v):
    return '' if v is None else str(v)


def main(src, out_dir):
    data = json.load(open(src, encoding='utf-8'))
    os.makedirs(out_dir, exist_ok=True)
    feed = os.path.join(out_dir, 'website-feed.csv')
    with open(feed, 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(FEED_HEADER)
        for a in data['activities']:
            s = a['sessions'][0]
            t1, t23 = a['terms']['t1'], a['terms']['t23']
            w.writerow([
                a['campus'], a['id'], a['title'], a['section'], a['typeLabel'], a['status'],
                ' & '.join(DAY_LABEL[x['day']] for x in a['sessions']), f"{s['start']} - {s['end']}",
                n(a['location']), f"{a['capacityMin']} - {a['capacityMax']}" if a['capacityMax'] is not None else '',
                ','.join(GRADE_TOKEN[g] for g in a['grades']),
                n(t1['weeks']), n(t1['perSession']), n(t1['admin']), n(t1['total']),
                n(t23['weeks']), n(t23['perSession']), n(t23['admin']), n(t23['total']),
                n(a.get('provider')), '', n(a.get('description')),
            ])
    settings = os.path.join(out_dir, 'website-settings.csv')
    with open(settings, 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(SETTINGS_HEADER)
        for campus, info in data['meta']['campuses'].items():
            for term in ('T1', 'T2&3'):
                w.writerow([campus, term, n(info.get('freeHeadStartEcas')), EXTRA_FEE[(campus, term)]])
    print(f'wrote {feed} ({len(data["activities"])} rows) and {settings}')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
