import { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Plus, Printer } from 'lucide-react';
import { ROOMS, canEdit, day, sameDay, time, toInput } from '../lib.js';
import { Field, Modal, formValues } from '../ui.jsx';

const monday = (offset) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
  return d;
};

export default function Hearings({ data, user, act }) {
  const [week, setWeek] = useState(0);
  const [editing, setEditing] = useState(null);
  const start = monday(week);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return d; });
  const edit = canEdit(user);

  async function submit(event) {
    const values = formValues(event);
    const body = { ...values, starts: new Date(values.starts).toISOString(), minutes: Number(values.minutes) };
    const ok = await act(editing.id ? 'hearings/' + editing.id : 'hearings', editing.id ? 'PUT' : 'POST', body, 'Hearing saved');
    if (ok) setEditing(null);
  }
  async function remove() {
    if (window.confirm('Cancel this hearing?') && await act('hearings/' + editing.id, 'DELETE', {}, 'Hearing cancelled')) setEditing(null);
  }
  const add = (date) => {
    const d = new Date(date);
    d.setHours(9, 0, 0, 0);
    setEditing({ starts: d, minutes: 60, room: ROOMS[0], case_id: data.cases[0]?.id });
  };

  return (
    <>
      <header className="head">
        <div><h1>Calendar</h1><p>{day(days[0], { day: 'numeric', month: 'long' })} – {day(days[6], { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
        <div className="row no-print">
          <button className="icon-btn" onClick={() => setWeek(week - 1)} aria-label="Previous week"><ChevronLeft /></button>
          <button className="btn" onClick={() => setWeek(0)}>This week</button>
          <button className="icon-btn" onClick={() => setWeek(week + 1)} aria-label="Next week"><ChevronRight /></button>
          <button className="icon-btn" onClick={() => window.print()} aria-label="Print this week"><Printer size={18} /></button>
          {edit && data.cases.length > 0 && <button className="btn primary" onClick={() => add(week ? days[0] : new Date())}><Plus size={18} />Hearing</button>}
        </div>
      </header>
      <motion.div className="week" key={week} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
        {days.map((d) => (
          <section key={d.toISOString()} className={sameDay(d, new Date()) ? 'today' : ''}>
            <h2>{day(d, { weekday: 'short' })}<span>{d.getDate()}</span></h2>
            {data.hearings.filter((h) => sameDay(h.starts, d)).map((h) => (
              <button key={h.id} className={'event r' + ROOMS.indexOf(h.room)} onClick={() => (edit ? setEditing(h) : (window.location.hash = '/cases/' + h.case_id))}>
                <b>{time(h.starts)} · {h.minutes} min</b><strong>{h.purpose}</strong><small>{h.case_id}</small><small>{h.room} · {h.judge}</small>
              </button>
            ))}
            {edit && data.cases.length > 0 && <button className="add-slot no-print" onClick={() => add(d)} aria-label={'Add hearing on ' + day(d)}><Plus size={16} /></button>}
          </section>
        ))}
      </motion.div>
      {data.cases.length === 0 && <p>Register a case before scheduling hearings.</p>}

      {editing && (
        <Modal title={editing.id ? 'Edit hearing' : 'Schedule a hearing'} onClose={() => setEditing(null)}>
          <form className="form" onSubmit={submit}>
            <div className="full"><Field label="Case" name="case_id" defaultValue={editing.case_id} options={data.cases.map((c) => [c.id, `${c.id} · ${c.title}`])} /></div>
            <div className="full"><Field label="Purpose" name="purpose" required maxLength="120" defaultValue={editing.purpose} /></div>
            <Field label="Date and time" name="starts" type="datetime-local" required defaultValue={toInput(editing.starts)} />
            <Field label="Minutes" name="minutes" type="number" min="15" max="480" step="5" required defaultValue={editing.minutes} />
            <Field label="Room" name="room" options={ROOMS} defaultValue={editing.room} />
            <Field label="Judge" name="judge" required maxLength="80" defaultValue={editing.judge || data.cases.find((c) => c.id === editing.case_id)?.judge} />
            <button className="btn primary full">Save hearing</button>
            {editing.id && <button type="button" className="btn danger full" onClick={remove}>Cancel hearing</button>}
          </form>
        </Modal>
      )}
    </>
  );
}
