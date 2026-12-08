import { motion } from 'motion/react';
import { AlertTriangle, CalendarDays, FolderOpen, Plus, Scale, Sparkles } from 'lucide-react';
import { STATUSES, TYPES, canEdit, day, sameDay, stamp, time } from '../lib.js';
import { CountUp, Empty, Tag } from '../ui.jsx';

const COLORS = ['#8F9BC4', '#2F48C9', '#C8F560', '#4A556F'];

function Donut({ cases }) {
  let offset = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 42 42" role="img" aria-label={STATUSES.map((s) => `${s}: ${cases.filter((c) => c.status === s).length}`).join(', ')}>
        {STATUSES.map((s, i) => {
          const share = cases.length ? (cases.filter((c) => c.status === s).length / cases.length) * 100 : 0;
          const start = offset;
          offset += share;
          return share > 0 && (
            <motion.circle key={s} cx="21" cy="21" r="15.915" fill="none" stroke={COLORS[i]} strokeWidth="6" strokeDashoffset={25 - start}
              initial={{ strokeDasharray: '0 100' }} animate={{ strokeDasharray: `${share} ${100 - share}` }} transition={{ duration: 0.9, delay: i * 0.1 }} />
          );
        })}
        <text x="21" y="23.5" textAnchor="middle">{cases.length}</text>
      </svg>
      <ul>{STATUSES.map((s, i) => <li key={s}><i style={{ background: COLORS[i] }} />{s}<b>{cases.filter((c) => c.status === s).length}</b></li>)}</ul>
    </div>
  );
}

export default function Overview({ data, user, act }) {
  const { cases, hearings, activity } = data;
  const today = hearings.filter((h) => sameDay(h.starts, new Date()));
  const upcoming = hearings.filter((h) => new Date(h.starts) >= new Date());
  const open = cases.filter((c) => c.status !== 'Closed');
  const urgent = open.filter((c) => c.priority === 'High');
  const max = Math.max(1, ...TYPES.map((t) => cases.filter((c) => c.type === t).length));
  const hour = new Date().getHours();
  const stats = [[FolderOpen, 'Open cases', open.length, 'cases'], [AlertTriangle, 'High priority', urgent.length, 'cases'], [CalendarDays, 'Hearings today', today.length, 'hearings'], [Scale, 'Upcoming hearings', upcoming.length, 'hearings']];
  const next = today.length ? today : upcoming.slice(0, 4);

  return (
    <>
      <section className="welcome">
        <div>
          <p>{day(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1>Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}, {user.name.split(' ')[0]}</h1>
        </div>
        <div className="row">
          {canEdit(user) && <a className="btn lime" href="#/cases/new"><Plus size={18} />New case</a>}
          <a className="btn ghost" href="#/assistant"><Sparkles size={17} />Research desk</a>
        </div>
      </section>

      {cases.length === 0 && (
        <div className="card">
          <Empty title="Your registry is empty">
            <p>Register your first case, or explore with clearly marked sample data.</p>
            {user.role === 'Admin' && <button className="btn" onClick={() => act('samples', 'POST', {}, 'Sample data loaded')}>Load sample data</button>}
          </Empty>
        </div>
      )}

      <div className="stats">
        {stats.map(([Icon, label, value, link], i) => (
          <motion.a key={label} href={'#/' + link} className="card stat" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }} whileHover={{ y: -4 }}>
            <span className="stat-icon"><Icon size={20} /></span><strong><CountUp value={value} /></strong><span>{label}</span>
          </motion.a>
        ))}
      </div>

      <div className="dash">
        <section className="card dark span2">
          <h2>{today.length ? 'Today’s cause list' : 'Next hearings'}</h2>
          {next.length === 0 && <p>No hearings scheduled.</p>}
          {next.map((h) => (
            <a className="cause" key={h.id} href={'#/cases/' + h.case_id}>
              <b>{time(h.starts)}</b>
              <span><strong>{h.purpose}</strong><small>{!today.length && day(h.starts) + ' · '}{h.case_id} · {h.judge}</small></span>
              <em>{h.room}</em>
            </a>
          ))}
        </section>
        <section className="card"><h2>Case status</h2><Donut cases={cases} /></section>
        <section className="card">
          <h2>Cases by type</h2>
          {TYPES.map((t) => {
            const n = cases.filter((c) => c.type === t).length;
            return (
              <div className="bar" key={t}>
                <span>{t}</span>
                <i><motion.b initial={{ width: 0 }} animate={{ width: (n / max) * 100 + '%' }} transition={{ duration: 0.8 }} /></i>
                <em>{n}</em>
              </div>
            );
          })}
        </section>
        <section className="card">
          <h2>Needs attention</h2>
          {urgent.length === 0 && <p className="muted">No high-priority cases.</p>}
          {urgent.slice(0, 5).map((c) => <a className="item" key={c.id} href={'#/cases/' + c.id}><span><code>{c.id}</code>{c.title}</span><Tag value={c.status} /></a>)}
        </section>
        <section className="card">
          <h2>Recent activity</h2>
          {activity.slice(0, 5).map((a) => <div className="item" key={a.id}><span>{a.action}<small>{a.user} · {stamp(a.at)}</small></span></div>)}
        </section>
      </div>
    </>
  );
}
