import sys, zipfile, re, json
from xml.etree import ElementTree as ET
NS={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
def col_idx(ref):
    letters=re.match(r'[A-Z]+',ref).group(0); n=0
    for ch in letters: n=n*26+ord(ch)-64
    return n-1
def load(path):
    z=zipfile.ZipFile(path)
    shared=[]
    if 'xl/sharedStrings.xml' in z.namelist():
        root=ET.fromstring(z.read('xl/sharedStrings.xml'))
        for si in root.findall('m:si',NS):
            shared.append(''.join(t.text or '' for t in si.iter('{%s}t'%NS['m'])))
    wb=ET.fromstring(z.read('xl/workbook.xml'))
    rels=ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
    relmap={r.get('Id'):r.get('Target') for r in rels}
    sheets=[]
    for s in wb.find('m:sheets',NS):
        rid=s.get('{%s}id'%NS['r']); target=relmap[rid]
        target=target.lstrip('/'); target=target if target.startswith('xl/') else 'xl/'+target
        sheets.append((s.get('name'), s.get('state','visible'), target))
    return z, shared, sheets
def rows(z, shared, target, limit=None):
    root=ET.fromstring(z.read(target)); out=[]
    for r in root.iter('{%s}row'%NS['m']):
        row={}
        for c in r.findall('m:c',NS):
            t=c.get('t'); v=c.find('m:v',NS); is_=c.find('m:is',NS)
            if t=='s' and v is not None: val=shared[int(v.text)]
            elif t=='inlineStr' and is_ is not None: val=''.join(x.text or '' for x in is_.iter('{%s}t'%NS['m']))
            else: val=v.text if v is not None else ''
            row[col_idx(c.get('r'))]=val
        if row:
            mx=max(row); out.append((int(r.get('r')), [row.get(i,'') for i in range(mx+1)]))
        if limit and len(out)>=limit: break
    return out
if __name__=='__main__':
    z,shared,sheets=load(sys.argv[1])
    if len(sys.argv)==2:
        for n,st,t in sheets:
            rs=rows(z,shared,t)
            print(f'{n!r:45} {st:8} rows={len(rs)}')
    else:
        name=sys.argv[2]; lim=int(sys.argv[3]) if len(sys.argv)>3 else 15
        t=[t for n,st,t in sheets if n==name][0]
        for rn,r in rows(z,shared,t,lim): print(rn, json.dumps(r, ensure_ascii=False)[:700])
