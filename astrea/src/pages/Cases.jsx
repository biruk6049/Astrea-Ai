import { useState } from 'react';
import { motion } from 'motion/react';
import { Columns3, Download, List, Pencil, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../api.js';
import { PRIORITIES, STATUSES, TYPES, canEdit, casesCsv, download, stamp } from '../lib.js';
import { Empty, Field, Modal, Tag, formValues, useToast } from '../ui.jsx';

function CaseForm({ current, act, reload, onClose }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const c = current || { type: 'Civil', status: 'Pending', priority: 'Medium' };

  async function submit(event) {
    const values = formValues(event);
    setBusy(true);
    if (current) {
      if (await act('cases/' + current.id, 'PUT', values, 'Case updated')) return onClose();
    } else {
      try {
        const { id } = await api('cases', 'POST', values);
        await reload();
        toast('Case registered as ' + id);
        window.location.hash = '/cases/' + id;
        return;
      } catch (error) { toast(error.message, true); }
    }
    setBusy(false);
  }

  return (
    <Modal title={current ? 'Edit ' + current.id : 'Register a case'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <div className="full"><Field label="Case title" name="title" required maxLength="160" defaultValue={c.title} /></div>
        <Field label="Type" name="type" options={TYPES} defaultValue={c.type} />
        <Field label="Assigned judge" name="judge" required maxLength="80" defaultValue={c.judge} />
        <Field label="Status" name="status" options={STATUSES} defaultValue={c.status} />
        <Field label="Priority" name="priority" options={PRIORITIES} defaultValue={c.priority} />
        <div className="full"><Field label="Parties" name="parties" maxLength="300" defaultValue={c.parties} /></div>
        <div className="full"><Field label="Notes" name="notes" area maxLength="4000" defaultValue={c.notes} /></div>
        <button className="btn primary full" disabled={busy}>Save case</button>
      </form>
    </Modal>
  );
}

function Detail({ found, data, user, act, reload }) {
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState('Summary');
  const hearings = data.hearings.filter((h) => h.case_id === found.id);
  const documents = data.documents.filter((d) => d.case_id === found.id);
  const history = data.activity.filter((a) => a.case_id === found.id);
  const step = STATUSES.indexOf(found.status);

  async function remove() {
    if (!window.confirm(`Delete ${found.id} with its hearings and records? This cannot be undone.`)) return;
    if (await act('cases/' + found.id, 'DELETE', {}, 'Case deleted')) window.location.hash = '/cases';
  }

  return (
    <>
      <header className="head">
        <div><code>{found.id}</code><h1>{found.title}</h1><div className="row"><Tag value={found.type} /><Tag value={found.priority} /></div></div>
        <div className="row">
          <a className="btn" href={'#/assistant/' + found.id}><Sparkles size={17} />Ask AI</a>
          {canEdit(user) && <button className="btn" onClick={() => setEditing(true)}><Pencil size={16} />Edit</button>}
          {user.role === 'Admin' && <button className="icon-btn danger" onClick={remove} aria-label="Delete case"><Trash2 size={18} /></button>}
        </div>
      </header>
      <ol className="stepper">
        {STATUSES.map((s, i) => (
          <li key={s} className={i <= step ? 'done' : ''}>
            <button disabled={!canEdit(user) || i === step} onClick={() => act('cases/' + found.id, 'PUT', { status: s }, 'Status set to ' + s)} aria-current={i === step ? 'step' : undefined}>{s}</button>
          </li>
        ))}
      </ol>
      <div className="tabs">
        {['Summary', 'Hearings', 'Records', 'History'].map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {t}{tab === t && <motion.span layoutId="tab" />}
          </button>
        ))}
      </div>
      <section className="card">
        {tab === 'Summary' && (
          <dl className="facts">
            <div><dt>Judge</dt><dd>{found.judge}</dd></div>
            <div><dt>Parties</dt><dd>{found.parties || 'Not recorded'}</dd></div>
            <div><dt>Registered</dt><dd>{stamp(found.created)}</dd></div>
            <div><dt>Last updated</dt><dd>{stamp(found.updated)}</dd></div>
            <div className="full"><dt>Notes</dt><dd>{found.notes || 'No notes yet.'}</dd></div>
          </dl>
        )}
        {tab === 'Hearings' && (hearings.length ? hearings.map((h) => <div className="item" key={h.id}><span>{h.purpose}<small>{h.room} · {h.judge}</small></span><code>{stamp(h.starts)}</code></div>) : <p>None scheduled. <a href="#/hearings">Open the calendar</a>.</p>)}
        {tab === 'Records' && (documents.length ? documents.map((d) => <div className="item" key={d.id}><span>{d.name}<small>{d.summary}</small></span>{d.filename ? <a href={`/api/documents/${d.id}/file`}>Download</a> : <Tag value={d.type} />}</div>) : <p>No records. <a href="#/documents">Add one</a>.</p>)}
        {tab === 'History' && (history.length ? history.map((a) => <div className="item" key={a.id}><span>{a.action}<small>{a.user}</small></span><code>{stamp(a.at)}</code></div>) : <p>No recorded history.</p>)}
      </section>
      {editing && <CaseForm current={found} act={act} reload={reload} onClose={() => setEditing(false)} />}
    </>
  );
}

export default function Cases({ data, user, act, reload, param }) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('All');
  const [view, setView] = useState('board');
  const [over, setOver] = useState('');
  const found = data.cases.find((c) => c.id === param);
  if (found) return <Detail found={found} data={data} user={user} act={act} reload={reload} />;

  const shown = data.cases.filter((c) => (type === 'All' || c.type === type) &&
    `${c.id} ${c.title} ${c.judge} ${c.parties}`.toLowerCase().includes(query.toLowerCase()));
  const move = (id, status) => {
    const c = data.cases.find((x) => x.id === id);
    if (c && c.status !== status) act('cases/' + id, 'PUT', { status }, `${id} moved to ${status}`);
  };

  return (
    <>
      <header className="head">
        <div><h1>Cases</h1><p>{data.cases.length} in the registry</p></div>
        <div className="row">
          <button className="btn" onClick={() => download('astrea-cases.csv', '﻿' + casesCsv(shown), 'text/csv')}><Download size={17} />CSV</button>
          {canEdit(user) && <a className="btn primary" href="#/cases/new"><Plus size={18} />New case</a>}
        </div>
      </header>
      <div className="toolbar">
        <label className="search-box"><Search size={17} /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search cases" aria-label="Search cases" /></label>
        <div className="chips">{['All', ...TYPES].map((t) => <button key={t} className={type === t ? 'on' : ''} aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>)}</div>
        <div className="segment">
          <button className={view === 'board' ? 'on' : ''} onClick={() => setView('board')} aria-label="Board view" aria-pressed={view === 'board'}><Columns3 size={17} /></button>
          <button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')} aria-label="List view" aria-pressed={view === 'list'}><List size={17} /></button>
        </div>
      </div>

      {shown.length === 0 ? <div className="card"><Empty title="No cases to show"><p>Change the filters or register a case.</p></Empty></div> : view === 'board' ? (
        <div className="kanban">
          {STATUSES.map((status) => (
            <section key={status} className={over === status ? 'over' : ''}
              onDragOver={(e) => { if (canEdit(user)) { e.preventDefault(); setOver(status); } }}
              onDragLeave={() => setOver('')}
              onDrop={(e) => { e.preventDefault(); setOver(''); move(e.dataTransfer.getData('text/plain'), status); }}>
              <h2>{status}<span>{shown.filter((c) => c.status === status).length}</span></h2>
              {shown.filter((c) => c.status === status).map((c) => (
                <motion.div layout layoutId={c.id} key={c.id} whileHover={{ y: -3 }}>
                  <a className="ticket" href={'#/cases/' + c.id} draggable={canEdit(user)} onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)}>
                    <code>{c.id}</code><strong>{c.title}</strong><small>{c.judge}</small>
                    <span className="row"><Tag value={c.type} /><Tag value={c.priority} /></span>
                  </a>
                </motion.div>
              ))}
            </section>
          ))}
        </div>
      ) : (
        <div className="card table">
          <table>
            <thead><tr><th>Number</th><th>Title</th><th>Type</th><th>Judge</th><th>Priority</th><th>Status</th></tr></thead>
            <tbody>{shown.map((c) => <tr key={c.id}><td><code>{c.id}</code></td><td><a href={'#/cases/' + c.id}>{c.title}</a></td><td>{c.type}</td><td>{c.judge}</td><td><Tag value={c.priority} /></td><td><Tag value={c.status} /></td></tr>)}</tbody>
          </table>
        </div>
      )}
      {param === 'new' && canEdit(user) && <CaseForm act={act} reload={reload} onClose={() => { window.location.hash = '/cases'; }} />}
    </>
  );
}
