"""Convert the ECA master sheet ("ECA Proposal HOF.xlsx") into the planner's mockup data.

Mockup only: the live site will read the Google Sheet directly (see docs/integration.md).
Run with:  python3 -I scripts/hof_to_json.py "data/ECA Proposal HOF.xlsx" app/src/data/hof.generated.json

Columns are read by POSITION (both campus tabs share the layout, but header wording differs and the
"no. wks / Fees per sess / Admin Fee" headers appear twice, once per term). The header row is checked
so a moved column fails loudly instead of publishing wrong data.
"""
import json, re, sys, datetime, os
sys.path.insert(0, os.path.dirname(__file__))
import xlsx_read as X

TABS = {'chaofah': 'ChaofahCity ECAs (ALL)', 'cherngtalay': 'Cherngtalay ECAs (ALL)'}
HEADER_ROW = 4
COL = dict(code=0, responsible=2, title=3, status=4, teacher=5, joined=10, day=11, time=13, location=14, capacity=15, type=16,
           t1_weeks=18, t1_per=19, t1_admin=20, t1_total=21, t23_weeks=24, t23_per=25, t23_admin=26, t23_total=27)
EXPECT = {0: 'unique code', 3: 'programme', 4: 'engage status', 11: 'day of the week', 13: 'time', 14: 'location',
          21: 't1 fees', 27: 't2&3 fees', 33: 'pre school', 48: 'year 13'}
GRADES = ['preschool', 'early-years', 'reception'] + [f'year-{n}' for n in range(1, 14)]
GRADE_COL0 = 33
DAYS = {'mon': 'monday', 'tue': 'tuesday', 'wed': 'wednesday', 'thu': 'thursday', 'fri': 'friday', 'sat': 'saturday'}
ERROR = re.compile(r'^#(N/A|REF!|VALUE!|DIV/0!|NAME\?|NUM!|NULL!)$', re.I)
EXCLUDE_STATUS = ('cancelled', 'remove eca')
INTERNAL_SECTIONS = re.compile(r'rainy day|staff dut|for parents|leadership', re.I)
INTERNAL_TITLES = re.compile(r'leadership|\blead\b|meeting|monitoring', re.I)
STATUS_LABEL = {'draft': 'Draft', 'ready for approval': 'Ready for approval', 'new eca': 'New ECA', 'change made': 'Change made',
                'active in engage': 'Active in Engage'}


def clean(v):
    v = '' if v is None else str(v).strip()
    return '' if ERROR.match(v) else v


def num(v):
    v = clean(v).replace(',', '')
    try:
        return round(float(v))
    except ValueError:
        return None


def status_of(v):
    text = re.sub(r'[^a-z ]', '', clean(v).lower()).strip()
    for k, label in STATUS_LABEL.items():
        if k in text:
            return label
    if any(x in text for x in EXCLUDE_STATUS):
        return 'excluded'
    return 'No status'


def kind_of(type_, section):
    t, s = type_.lower(), section.lower()
    if 'duty' in t:
        return None
    if 'booster' in t:
        return 'booster'
    if 'extension' in t or 'vapp' in s or 'very able' in s:
        if 'additional support' in s or 'additonal support' in s:
            return 'aen'
        if 'english as an additional' in s:
            return 'eal'
        return 'vapp'
    if 'academ' in t:
        return 'academy'
    if 'outside provider' in t or 'outsourced' in s:
        return 'external'
    if 'fee paid' in t:
        return 'paid-headstart'
    if 'headstart ecas' in t:
        return 'headstart'
    return 'headstart'


def minutes(hhmm):
    h, m = hhmm.split(':')
    return int(h) * 60 + int(m)


def sessions_of(day, time):
    times = re.findall(r'(\d{1,2}[:.]\d{2})', time)
    days = [DAYS[d[:3].lower()] for d in re.findall(r'(Mon|Tue|Wed|Thu|Fri|Sat)[a-z]*', day, re.I)]
    if len(times) < 2 or not days:
        return []
    start, end = (t.replace('.', ':').zfill(5) for t in times[:2])
    return [dict(day=d, start=start, end=end, startMinutes=minutes(start), endMinutes=minutes(end)) for d in dict.fromkeys(days)]


def capacity(v):
    m = re.match(r'\s*(\d+)\s*-\s*(\d+)', clean(v))
    return (int(m.group(1)), int(m.group(2))) if m else (None, None)


def title_years(title):
    """Year numbers a title names, e.g. 'Years 2 to 6' -> {2..6}, 'Year 4 & 5' -> {4,5}. Empty set if none."""
    t = title.replace('_', ' ')
    m = re.search(r'Years?\s+(\d{1,2})\s*(?:-|to|–)\s*(\d{1,2})', t, re.I)
    if m:
        a, b = int(m.group(1)), int(m.group(2))
        return set(range(min(a, b), max(a, b) + 1))
    m = re.search(r'Years?\s+((?:\d{1,2}\s*(?:&|and|,)\s*)*\d{1,2})', t, re.I)
    return {int(x) for x in re.findall(r'\d{1,2}', m.group(1))} if m else set()


def free_allowance(banner):
    words = {'one': 1, 'two': 2, 'three': 3, 'four': 4}
    m = re.search(r'\*?\s*(\d+|one|two|three|four)\s+sessions?\s+(?:are\s+)?offered', banner, re.I)
    if not m:
        return None
    v = m.group(1).lower()
    return int(v) if v.isdigit() else words[v]


def main(src, out):
    z, shared, sheets = X.load(src)
    by_name = {n: t for n, s, t in sheets}
    activities, report, campuses = [], {}, {}
    for campus, tab in TABS.items():
        rows = dict(X.rows(z, shared, by_name[tab]))
        header = [clean(h).lower() for h in rows[HEADER_ROW]]
        for i, want in EXPECT.items():
            got = header[i] if i < len(header) else ''
            if not got.startswith(want):
                raise SystemExit(f'{tab}: column {i} is {got!r}, expected {want!r}. The sheet layout changed; update COL/EXPECT.')
        banner = ' '.join(clean(x) for x in rows.get(3, []))
        campuses[campus] = {'freeHeadStartEcas': free_allowance(banner), 'banner': re.sub(r'\s+', ' ', banner).strip()}
        section, kept, skipped, attention = '', 0, {}, []
        for n in sorted(r for r in rows if r > HEADER_ROW):
            r = rows[n] + [''] * 60
            code, title = clean(r[COL['code']]), clean(r[COL['title']])
            if not code:
                if title:
                    section = title
                continue
            why = None
            status = status_of(r[COL['status']])
            type_ = clean(r[COL['type']])
            kind = kind_of(type_, section)
            sess = sessions_of(clean(r[COL['day']]), clean(r[COL['time']]))
            grades = [g for i, g in enumerate(GRADES) if clean(r[GRADE_COL0 + i]) in ('1', '1.0')]
            if not title: why = 'no title'
            elif kind is None: why = 'duty'
            elif status == 'excluded': why = 'cancelled/removed'
            elif section.lower().startswith('eca monitoring'): why = 'monitoring'
            elif not sess: why = 'no day/time'
            elif not grades and not title_years(title): why = 'no year groups'
            if not why and (INTERNAL_SECTIONS.search(section) or INTERNAL_TITLES.search(title)):
                why = 'internal (staff, parents, rainy-day)'
            if why:
                skipped[why] = skipped.get(why, 0) + 1
                real = why in ('no day/time', 'no year groups') and not INTERNAL_SECTIONS.search(section) and not INTERNAL_TITLES.search(title)
                if real:
                    attention.append(dict(code=code, row=n, title=title, section=section, problem=why))
                continue
            named = title_years(title)
            ticked = {int(g.split('-')[1]) for g in grades if g.startswith('year-')}
            if named and (not ticked or not ticked <= named):
                problem = 'no year groups ticked' if not ticked else f"year groups ticked ({', '.join(str(y) for y in sorted(ticked - named))}) not in the title"
                attention.append(dict(code=code, row=n, title=title, section=section, problem=problem + ' (planner uses the title years)'))
                # Until the sheet is fixed, trust the years named in the title (mockup rule; see docs/integration.md).
                grades = [f'year-{y}' for y in sorted(named) if 1 <= y <= 13]
            cmin, cmax = capacity(r[COL['capacity']])
            terms = {}
            for t in ('t1', 't23'):
                terms[t] = dict(weeks=num(r[COL[f'{t}_weeks']]), perSession=num(r[COL[f'{t}_per']]),
                                admin=num(r[COL[f'{t}_admin']]), total=num(r[COL[f'{t}_total']]))
            responsible = clean(r[COL['responsible']])
            provider = None
            if kind == 'external':
                m = re.search(r'\bwith\s+(.+?)(?:\s*[:(]|$)', section) or re.search(r'\bwith\s+(.+?)(?:\s*[:(]|$)', title)
                provider = (m.group(1).strip() if m else None) or (responsible if responsible and 'eca team' not in responsible.lower() else None)
            activities.append(dict(
                key=f'{campus}:{code}', id=code, sourceRow=n, campus=campus, title=title, section=section, group=section,
                kind=kind, quotaBased=kind in ('headstart', 'booster'), feeThb=terms['t23']['total'] or 0,
                teacher=clean(r[COL['joined']]) or clean(r[COL['teacher']]) or None,
                location=clean(r[COL['location']]) or None, capacityMin=cmin, capacityMax=cmax, grades=grades, sessions=sess,
                offCampus=bool(re.search(r'off[- ]?campus', clean(r[COL['location']]), re.I)),
                invitationOnly='invitation only' in section.lower() or kind == 'vapp',
                selectable=True, dataNote=None,
                status=status, typeLabel=type_, provider=provider,
                terms=terms, description=None,
            ))
            kept += 1
        report[campus] = {'kept': kept, 'skipped': skipped, 'needsAttention': attention}
    # Website descriptions (hidden tab, empty for now): joined by Unique Code when filled in.
    desc_tab = by_name.get('WebsiteDesciptions')
    if desc_tab:
        drows = X.rows(z, shared, desc_tab)
        by_code = {clean(r[0]): clean(r[1]) for _, r in drows if len(r) > 1 and clean(r[0])}
        for a in activities:
            a['description'] = by_code.get(a['id']) or None
    # Shareable list for the ECA team (no staff or fee data in it).
    import csv
    report_dir = os.path.join(os.path.dirname(out), '..', '..', '..', 'data', 'generated')
    os.makedirs(report_dir, exist_ok=True)
    with open(os.path.join(report_dir, 'needs-attention.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['Campus', 'Sheet row', 'Unique Code', 'Programme', 'Section', 'Problem'])
        for c, rep_ in report.items():
            for item in rep_['needsAttention']:
                w.writerow([c, item['row'], item['code'], item['title'], item['section'], item['problem']])
    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    snapshot = dict(revision=now, previousRevision=None,
                    changeSummary=dict(added=0, restored=0, retired=0, changed=0, scheduleChanges=0, feeChanges=0, gradeChanges=0),
                    retiredActivities=[], changeHistory=[],
                    meta=dict(academicYear='2026–2027', term='Terms 2 & 3', generatedAt=now, source=os.path.basename(src),
                              sources=[], sourceRows={}, campuses=campuses, report=report),
                    activities=activities)
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(snapshot, f, ensure_ascii=False)
    for c, rep_ in report.items():
        for item in rep_['needsAttention']:
            print(f"  needs attention [{c}] row {item['row']} {item['code']}: {item['title']} ({item['problem']})")
    print(json.dumps(dict(report={c: {k: v for k, v in r.items() if k != 'needsAttention'} for c, r in report.items()}, campuses={k: v['freeHeadStartEcas'] for k, v in campuses.items()}, total=len(activities)), indent=1))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
