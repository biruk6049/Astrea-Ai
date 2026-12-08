import { download } from '../lib.js';
import { Field, formValues } from '../ui.jsx';

export default function Settings({ data, user, act }) {
  async function password(event) {
    const values = formValues(event);
    const form = event.target;
    if (await act('password', 'POST', values, 'Password changed')) form.reset();
  }
  const samples = data.cases.filter((c) => c.sample).length;
  return (
    <>
      <header className="head"><div><h1>Settings</h1><p>{user.email} · {user.role}</p></div></header>
      <form className="card form narrow" onSubmit={password}>
        <h2 className="full">Change password</h2>
        <Field label="Current password" name="current" type="password" required autoComplete="current-password" />
        <Field label="New password" name="next" type="password" required minLength="8" maxLength="128" autoComplete="new-password" />
        <button className="btn primary full">Update password</button>
      </form>
      {user.role === 'Admin' && (
        <section className="card narrow">
          <h2>Data</h2>
          <p>Back up the whole database by stopping the server and copying the <code>data</code> folder.</p>
          <div className="row">
            <button className="btn" onClick={() => download('astrea-index.json', JSON.stringify({ cases: data.cases, hearings: data.hearings, documents: data.documents }, null, 2), 'application/json')}>Export index (JSON)</button>
            {samples > 0 && <button className="btn danger" onClick={() => window.confirm('Remove all sample cases?') && act('samples', 'DELETE', {}, 'Sample data removed')}>Remove sample data</button>}
          </div>
        </section>
      )}
    </>
  );
}
