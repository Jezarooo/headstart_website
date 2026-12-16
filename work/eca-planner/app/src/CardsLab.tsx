import { useState } from 'react';
import {
  Building2, CalendarDays, Check, ChevronDown, Clock, GraduationCap, Info, Languages, MapPin, Music, Plus, Trophy, Users,
  type LucideIcon,
} from 'lucide-react';
import catalogJson from './data/hof.generated.json';
import type { Activity } from './types';
import './v4.css';
import './cards-lab.css';

/** Card layout comparison (mockup only). Same real activities from the master sheet, three layouts, sample blurbs. */

interface TermFees { weeks: number | null; perSession: number | null; admin: number | null; total: number | null }
type Item = Activity & { terms: Record<'t1' | 't23', TermFees>; provider: string | null };
const all = (catalogJson as unknown as { activities: Item[] }).activities;

const PICKS: Array<{ code: string; blurb: string; category: string; Icon: LucideIcon; priceNote?: string }> = [
  {
    code: 'chaofah:B8DDB5DB', category: 'Languages & stories', Icon: Languages,
    blurb: 'Explore a different country each week through games, food, crafts and stories. A relaxed club for curious children who like making things and sharing what they find.',
  },
  {
    code: 'chaofah:D8C57A10', category: 'STEM & thinking', Icon: Info,
    blurb: 'Children build simple games and smart projects while learning how coding and AI work. Small groups, taught by CYBERone Phuket; laptops are provided.',
  },
  {
    code: 'chaofah:8E1F64B0', category: 'Sport', Icon: Trophy,
    blurb: 'Squad training for U9 boys three times a week, building skills, fitness and teamwork, with fixtures against other schools across the term.',
  },
  {
    code: 'chaofah:56BB2399', category: 'Music, dance & drama', Icon: Music,
    blurb: 'High-energy jazz dance building rhythm, flexibility and stage confidence, finishing with a performance for families at the end of term.',
  },
];
const DAY: Record<string, string> = { monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat' };
const thb = (n: number) => `${n.toLocaleString('en-GB')} THB`;
const tidy = (title: string) => {
  const [main, ...rest] = title.replace(/_/g, ' ').replace(/\s+/g, ' ').split(':');
  return { main: main.trim(), detail: rest.join(':').trim() };
};
const when = (a: Item) => {
  const days = a.sessions.map((s) => DAY[s.day]);
  return `${days.join(', ')} ${a.sessions[0].start}–${a.sessions[0].end}`;
};
const priceOf = (a: Item) => (a.quotaBased ? 0 : a.terms.t23.total ?? 0);
const kindLabel = (a: Item) => ({
  headstart: 'HeadStart ECA', booster: 'Booster', academy: 'Academy', external: 'Outside provider', 'paid-headstart': 'HeadStart fee-paid', vapp: 'VAPP', aen: 'AEN', eal: 'EAL',
} as Record<string, string>)[a.kind] ?? a.kind;

const items = PICKS.map((pick) => ({ ...pick, a: all.find((x) => x.key === pick.code) })).filter((x): x is typeof x & { a: Item } => Boolean(x.a));

function AddButton() {
  const [on, setOn] = useState(false);
  return (
    <button className={`v2-btn ${on ? 'is-gold' : ''}`} onClick={() => setOn(!on)} aria-pressed={on}>
      {on ? <><Check size={16} />Added</> : <><Plus size={16} />Add to plan</>}
    </button>
  );
}
function Price({ a }: { a: Item }) {
  const p = priceOf(a);
  return <span className={`v2-price ${p === 0 ? 'is-included' : ''}`}>{p === 0 ? 'Included' : thb(p)}</span>;
}

/* A: v4 as it is now. Blurb (3 lines) under the title, icon list, extra facts behind "More details". */
function CardA({ a, blurb, category, Icon }: (typeof items)[number]) {
  const [open, setOpen] = useState(false);
  const { main, detail } = tidy(a.title);
  const f = a.terms.t23;
  return (
    <article className="v2-card">
      <div className="v2-card-top"><span className="v3-cat"><Icon size={14} />{category}</span><Price a={a} /></div>
      <h4 className="v2-card-title">{main}</h4>
      {detail && <p className="v2-card-detail">{detail}</p>}
      <p className="v4-blurb">{blurb}</p>
      <ul className="v2-meta">
        <li><Clock size={15} />{when(a)}</li>
        {a.location && <li><MapPin size={15} />{a.location}</li>}
        {f.weeks ? <li><CalendarDays size={15} />{f.weeks} sessions · Terms 2 &amp; 3</li> : null}
        {a.provider && <li><Building2 size={15} />Run by {a.provider}</li>}
      </ul>
      {open && (
        <dl className="v2-more">
          {a.capacityMax !== null && <><dt>Group size</dt><dd>{a.capacityMin}–{a.capacityMax}</dd></>}
          {f.perSession ? <><dt>Fee breakdown</dt><dd>{f.weeks} × {thb(f.perSession)}{f.admin ? ` + ${thb(f.admin)} admin` : ''}</dd></> : null}
        </dl>
      )}
      <div className="v2-card-actions"><button className="v2-link" onClick={() => setOpen(!open)}>{open ? 'Less' : 'More details'}</button><AddButton /></div>
    </article>
  );
}

/* B: fact grid. Provider/type badge under the title, blurb, then a 2x2 grid of the key facts; fee breakdown sits under the price. */
function CardB({ a, blurb, category, Icon }: (typeof items)[number]) {
  const { main, detail } = tidy(a.title);
  const f = a.terms.t23;
  return (
    <article className="v2-card lab-b">
      <div className="v2-card-top"><span className="v3-cat"><Icon size={14} />{category}</span>
        <span className="lab-b-price"><Price a={a} />{f.perSession ? <small>{f.weeks} × {thb(f.perSession)}{f.admin ? ` + ${thb(f.admin)} admin` : ''}</small> : null}</span>
      </div>
      <h4 className="v2-card-title">{main}</h4>
      <p className="lab-badges">
        <span>{kindLabel(a)}</span>
        {a.provider && <span className="is-provider"><Building2 size={12} />{a.provider}</span>}
        {detail && <span className="is-plain">{detail}</span>}
      </p>
      <p className="v4-blurb">{blurb}</p>
      <dl className="lab-facts">
        <div><dt><Clock size={13} />When</dt><dd>{when(a)}</dd></div>
        <div><dt><MapPin size={13} />Where</dt><dd>{a.location ?? 'TBC'}</dd></div>
        <div><dt><CalendarDays size={13} />Sessions</dt><dd>{f.weeks ? `${f.weeks} this term` : 'See details'}</dd></div>
        <div><dt><Users size={13} />Group</dt><dd>{a.capacityMax !== null ? `${a.capacityMin}–${a.capacityMax} children` : 'TBC'}</dd></div>
      </dl>
      <div className="v2-card-actions"><span /><AddButton /></div>
    </article>
  );
}

/* C: compact. One line of key facts as chips; the blurb and everything else open under "About this activity". */
function CardC({ a, blurb, category, Icon }: (typeof items)[number]) {
  const [open, setOpen] = useState(false);
  const { main, detail } = tidy(a.title);
  const f = a.terms.t23;
  return (
    <article className="v2-card lab-c">
      <div className="v2-card-top"><span className="v3-cat"><Icon size={14} />{category}</span><Price a={a} /></div>
      <h4 className="v2-card-title">{main}</h4>
      {detail && <p className="v2-card-detail">{detail}</p>}
      <p className="lab-chips">
        <span><Clock size={13} />{when(a)}</span>
        {f.weeks ? <span><CalendarDays size={13} />{f.weeks} sessions</span> : null}
        {a.provider && <span><Building2 size={13} />{a.provider}</span>}
      </p>
      <button className="lab-about" onClick={() => setOpen(!open)} aria-expanded={open}>
        About this activity<ChevronDown size={16} />
      </button>
      {open && (
        <div className="lab-about-body">
          <p>{blurb}</p>
          <dl className="v2-more">
            {a.location && <><dt>Where</dt><dd>{a.location}</dd></>}
            {a.capacityMax !== null && <><dt>Group size</dt><dd>{a.capacityMin}–{a.capacityMax}</dd></>}
            {f.perSession ? <><dt>Fee breakdown</dt><dd>{f.weeks} × {thb(f.perSession)}{f.admin ? ` + ${thb(f.admin)} admin` : ''}</dd></> : null}
            <dt>Type</dt><dd>{kindLabel(a)}</dd>
          </dl>
        </div>
      )}
      <div className="v2-card-actions"><span /><AddButton /></div>
    </article>
  );
}

const VARIANTS = [
  {
    id: 'A', title: 'A · Blurb first, details on demand (current v4)', Card: CardA,
    pros: 'Blurb always visible, so parents learn what it is at a glance. Cards stay a similar height.',
    cons: 'The facts are a plain list; fees and group size are hidden until "More details".',
  },
  {
    id: 'B', title: 'B · Fact grid', Card: CardB,
    pros: 'Everything a parent compares (when, where, sessions, group size, fee breakdown, provider) is visible without clicking.',
    cons: 'Tallest card, so fewer fit on screen. More to scan in a list of 90.',
  },
  {
    id: 'C', title: 'C · Compact, expand for more', Card: CardC,
    pros: 'Shortest card, so the most activities fit on screen. Good for scanning long days.',
    cons: 'The blurb is hidden until opened, so parents may not read it at all.',
  },
];

export default function CardsLab() {
  return (
    <div className="v2 lab">
      <section className="lab-intro">
        <p className="v2-eyebrow">Card mockups · for feedback</p>
        <div className="v3-heading-bordered"><h2>Which card layout works best?</h2></div>
        <p>The same four real activities from the ECA master sheet (Chaofah, Year 3, Terms 2 &amp; 3), shown three ways. The blurbs are <strong>sample text</strong> written for this mockup. Real ones will come from the sheet's Website Descriptions tab. Buttons and "More" links work so you can try them.</p>
      </section>
      {VARIANTS.map(({ id, title, Card, pros, cons }) => (
        <section key={id} className="lab-variant">
          <div className="lab-variant-head">
            <h3>{title}</h3>
            <p><strong>Good:</strong> {pros} <strong>Watch:</strong> {cons}</p>
          </div>
          <div className="v2-grid">
            {items.map((item) => <Card key={item.code} {...item} />)}
          </div>
        </section>
      ))}
      <p className="lab-note"><GraduationCap size={15} /> Prices: HeadStart ECAs show "Included" (within the free allowance); academy and fee-paid prices are the Terms 2 &amp; 3 totals from the sheet.</p>
    </div>
  );
}
