"""One-off: make app/src/v5.css read V2 design tokens (--hsds-*), keeping today's value as every fallback.

On a site without --hsds-* tokens (live today) every value resolves to exactly what it was, so the planner
looks the same. On V2 the tokens take over. Run once from work/eca-planner/:

    python3 -I scripts/tokenize_css.py app/src/v5.css

The print block and plain #fff / #000 are left alone. Safe to run twice (a second run changes nothing).
"""
import re, sys

TOKEN_BLOCK_START = '  /* Design tokens: V2 tokens (--hsds-*) first, today\'s value as the fallback. */'

# Old :root variables -> new definitions.
ROOT_VARS = {
    '--navy: #003057;': '--navy: var(--hsds-navy-700, #003057);',
    '--navy-2: #0a4377;': '--navy-2: var(--hsds-navy-600, #0a4377);',
    '--gold: #f0b323;': '--gold: var(--hsds-gold-400, #f0b323);',
    '--gold-soft: #fdf3da;': '--gold-soft: var(--hsds-gold-50, #fdf3da);',
    '--ink: #4a5568;': '--ink: var(--hsds-text-default, #4a5568);',
    '--line: #e2e8f0;': '--line: var(--hsds-border-default, #e2e8f0);',
    '--soft: #f8fafc;': '--soft: var(--hsds-surface-muted, #f8fafc);',
    '--green: #1f7a4d;': '--green: var(--hsds-status-success-text, #1f7a4d);',
    '--red: #b2412f;': '--red: var(--hsds-status-error-text, #b2412f);',
    '--head: "Montserrat", sans-serif;': '--head: var(--hsds-font-heading, "Montserrat", "Prompt", sans-serif);',
    '--body: "Open Sans", sans-serif;': '--body: var(--hsds-font-body, "Open Sans", "Noto Sans Thai", sans-serif);',
}

NEW_VARS = '''  --navy-50: var(--hsds-navy-50, #e2ecf5);
  --navy-100: var(--hsds-navy-100, #cfe0f0);
  --navy-200: var(--hsds-navy-200, #a9c2dc);
  --navy-300: var(--hsds-navy-300, #7f9cba);
  --gold-50: var(--hsds-gold-50, #fffdf6);
  --gold-300: var(--hsds-gold-300, #f5c24a);
  --gold-text: var(--hsds-gold-700, #8a5a00);
  --gold-text-deep: var(--hsds-gold-800, #7a4f00);
  --slate-100: var(--hsds-slate-100, #f1f5f9);
  --slate-300: var(--hsds-slate-300, #cbd5e1);
  --slate-400: var(--hsds-slate-400, #94a3b8);
  --slate-500: var(--hsds-slate-500, #64748b);
  --slate-600: var(--hsds-slate-600, #475569);
  --slate-700: var(--hsds-slate-700, #334155);
  --slate-900: var(--hsds-slate-900, #0f172a);
  --surface: var(--hsds-surface-muted, #fbfbfc);
  --red-line: var(--hsds-status-error-line, #f1d5cf);
  --red-on-dark: #ffd3c9;
  --live-dot: #4ade80;
  --radius-3: var(--hsds-radius-s, 3px);
  --radius-4: var(--hsds-radius-s, 4px);
  --radius-6: var(--hsds-radius-s, 6px);
  --radius-8: var(--hsds-radius-m, 8px);
  --radius-10: var(--hsds-radius-m, 10px);
  --radius-11: var(--hsds-radius-m, 11px);
  --radius-12: var(--hsds-radius-m, 12px);
  --radius-13: var(--hsds-radius-m, 13px);
  --radius-14: var(--hsds-radius-m, 14px);
  --radius-16: var(--hsds-radius-l, 16px);
  --radius-18: var(--hsds-radius-l, 18px);
  --radius-20: var(--hsds-radius-l, 20px);
  --radius-pill: var(--hsds-radius-pill, 50px);
  --shadow-rest: var(--hsds-shadow-1, 0 1px 2px rgba(0,48,87,.06));
  --shadow-hover: var(--hsds-shadow-1, 0 6px 18px rgba(0, 48, 87, .08));
  --shadow-badge: var(--hsds-shadow-1, 0 3px 8px rgba(178, 65, 47, .25));
  --shadow-chip: var(--hsds-shadow-1, 0 4px 10px rgba(0, 48, 87, .25));
  --shadow-bar: var(--hsds-shadow-2, 0 6px 16px rgba(0, 48, 87, .12));
  --shadow-topbar: var(--hsds-shadow-2, 0 8px 20px rgba(0, 48, 87, .2));
  --shadow-panel: var(--hsds-shadow-2, 0 8px 22px rgba(0, 48, 87, .22));
  --shadow-float: var(--hsds-shadow-2, 0 8px 24px rgba(0, 30, 60, .3));
  --shadow-swap: var(--hsds-shadow-2, 0 10px 24px rgba(0, 30, 60, .18));
  --shadow-pop: var(--hsds-shadow-3, 0 10px 30px rgba(0, 30, 60, .28));
  --shadow-tip: var(--hsds-shadow-3, 0 12px 28px rgba(0, 30, 60, .3));
  --shadow-sheet: var(--hsds-shadow-3, 0 16px 40px rgba(0, 20, 40, .35));
  /* Sticky bars sit this far from the top of the window: today's header height on live. V2 sets
     --hs-eca-sticky-top in its own CSS (header strip + admin bar); the plugin never sets it. */
  --top: var(--hs-eca-sticky-top, 88px);
'''

HEX = {
    '#003057': 'var(--navy)', '#0a4377': 'var(--navy-2)', '#f0b323': 'var(--gold)', '#fdf3da': 'var(--gold-soft)',
    '#4a5568': 'var(--ink)', '#e2e8f0': 'var(--line)', '#f8fafc': 'var(--soft)', '#1f7a4d': 'var(--green)',
    '#b2412f': 'var(--red)', '#e2ecf5': 'var(--navy-50)', '#cfe0f0': 'var(--navy-100)', '#a9c2dc': 'var(--navy-200)',
    '#7f9cba': 'var(--navy-300)', '#fffdf6': 'var(--gold-50)', '#f5c24a': 'var(--gold-300)', '#8a5a00': 'var(--gold-text)',
    '#7a4f00': 'var(--gold-text-deep)', '#f1f5f9': 'var(--slate-100)', '#cbd5e1': 'var(--slate-300)',
    '#94a3b8': 'var(--slate-400)', '#64748b': 'var(--slate-500)', '#475569': 'var(--slate-600)',
    '#334155': 'var(--slate-700)', '#0f172a': 'var(--slate-900)', '#fbfbfc': 'var(--surface)',
    '#f1d5cf': 'var(--red-line)', '#ffd3c9': 'var(--red-on-dark)', '#4ade80': 'var(--live-dot)',
}

SHADOWS = {
    '0 1px 2px rgba(0,48,87,.06)': 'var(--shadow-rest)',
    '0 6px 18px rgba(0, 48, 87, .08)': 'var(--shadow-hover)',
    '0 3px 8px rgba(178, 65, 47, .25)': 'var(--shadow-badge)',
    '0 4px 10px rgba(0, 48, 87, .25)': 'var(--shadow-chip)',
    '0 6px 16px rgba(0, 48, 87, .12)': 'var(--shadow-bar)',
    '0 8px 20px rgba(0, 48, 87, .2)': 'var(--shadow-topbar)',
    '0 8px 22px rgba(0, 48, 87, .22)': 'var(--shadow-panel)',
    '0 8px 24px rgba(0, 30, 60, .3)': 'var(--shadow-float)',
    '0 10px 24px rgba(0, 30, 60, .18)': 'var(--shadow-swap)',
    '0 10px 30px rgba(0, 30, 60, .28)': 'var(--shadow-pop)',
    '0 12px 28px rgba(0, 30, 60, .3)': 'var(--shadow-tip)',
    '0 16px 40px rgba(0, 20, 40, .35)': 'var(--shadow-sheet)',
}

# Header-dependent offsets, written relative to --top (88px on live, so the numbers are unchanged).
def rel(px):
    d = px - 88
    return 'var(--top)' if d == 0 else f'calc(var(--top) {"+" if d > 0 else "-"} {abs(d)}px)'

def offsets(line):
    line = re.sub(r'(position: sticky; top: )(88|90|96|130)px', lambda m: m.group(1) + rel(int(m.group(2))), line)
    line = re.sub(r'(\.v3-focus \{ top: )(90)px', lambda m: m.group(1) + rel(90), line)
    line = re.sub(r'(\.v3-day-heading \{ top: )(158|70)px', lambda m: m.group(1) + rel(int(m.group(2))), line)
    line = re.sub(r'(\.v2-week-col \{ top: )(162)px', lambda m: m.group(1) + rel(162), line)
    line = re.sub(r'(\.mode-3 \.v5-topbar \{ top: )(150)px', lambda m: m.group(1) + rel(150), line)
    line = re.sub(r'scroll-margin-top: (130|140|150)px', lambda m: 'scroll-margin-top: ' + rel(int(m.group(1))), line)
    line = re.sub(r'calc\(100vh - (146|178)px\)', lambda m: f'calc(100vh - var(--top) - {int(m.group(1)) - 88}px)', line)
    return line

def radius(m):
    vals = m.group(1).split()
    out = []
    for v in vals:
        if v == '50px': out.append('var(--radius-pill)')
        elif re.fullmatch(r'(3|4|6|8|10|11|12|13|14|16|18|20)px', v): out.append(f'var(--radius-{v[:-2]})')
        else: out.append(v)
    return 'border-radius: ' + ' '.join(out)

def main(path):
    src = open(path).read()
    if TOKEN_BLOCK_START in src:
        print('already tokenized; nothing to do'); return
    lines = src.split('\n')
    out, in_root, in_print, depth = [], False, False, 0
    for i, line in enumerate(lines):
        if line.startswith(':root {'):
            in_root = True; out.append(line); out.append(TOKEN_BLOCK_START); continue
        if in_root:
            s = line.strip()
            if s in ROOT_VARS:
                out.append('  ' + ROOT_VARS[s]); continue
            if s.startswith('--gap:'):
                out.append(line); out.append(NEW_VARS.rstrip('\n')); continue
            if s == '}':
                in_root = False
            out.append(offsets(line)); continue
        if line.startswith('@media print'):
            in_print = True
        if in_print:
            out.append(line)
            depth += line.count('{') - line.count('}')
            if depth <= 0: in_print = False; depth = 0
            continue
        for k, v in SHADOWS.items():
            line = line.replace(k, v)
        line = re.sub(r'#[0-9a-fA-F]{6}\b', lambda m: HEX.get(m.group(0).lower(), m.group(0)), line)
        line = re.sub(r'border-radius: ([^;}]+?)(?=\s*[;}])', radius, line)
        line = offsets(line)
        out.append(line)
    open(path, 'w').write('\n'.join(out))
    left = re.findall(r'#[0-9a-fA-F]{6}\b', '\n'.join(o for o in out))
    print('done; 6-digit hex left anywhere:', sorted(set(left)))

if __name__ == '__main__':
    main(sys.argv[1])
