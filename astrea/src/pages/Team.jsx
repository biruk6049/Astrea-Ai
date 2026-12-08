import { day } from '../lib.js';

export default function Team({ data, user, act }) {
  const waiting = data.users.filter((u) => u.role === 'Pending').length;
  return (
    <>
      <header className="head"><div><h1>Team</h1><p>{waiting ? `${waiting} waiting for approval` : 'Everyone has a role'}</p></div></header>
      <section className="card">
        {data.users.map((u) => (
          <div className="item" key={u.id}>
            <span className="row">
              <span className="avatar" aria-hidden="true">{u.name.slice(0, 1).toUpperCase()}</span>
              <span>{u.name}<small>{u.email} · joined {day(u.created)}</small></span>
            </span>
            <select value={u.role} disabled={u.id === user.id} aria-label={'Role for ' + u.name}
              onChange={(e) => act('users/' + u.id, 'PUT', { role: e.target.value }, `${u.name} is now ${e.target.value}`)}>
              {['Admin', 'Clerk', 'Judge', 'Pending'].map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
        ))}
      </section>
      <p className="muted">Admin: everything. Clerk: register and edit. Judge: read and use the research desk. Pending: no access.</p>
    </>
  );
}
