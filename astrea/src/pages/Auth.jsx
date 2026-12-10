import { useState } from 'react';
import { motion } from 'motion/react';
import { Eye, EyeOff } from 'lucide-react';
import { api } from '../api.js';
import { Field, Logo, Mark, ThemeToggle, formValues } from '../ui.jsx';

export default function Auth({ mode, firstRun, offline, onDone, theme, toggle }) {
  const creating = mode === 'signup';
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(event) {
    const values = formValues(event);
    setBusy(true);
    setError('');
    try {
      await api(creating ? 'signup' : 'signin', 'POST', values);
      await onDone();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-art">
        <a href="#/" aria-label="Astrea home"><Logo /></a>
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6 }}><Mark /></motion.div>
        <p>Justice, in clear order.</p>
      </div>
      <div className="auth-side">
        <div className="auth-theme"><ThemeToggle theme={theme} toggle={toggle} /></div>
        <motion.form onSubmit={submit} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1>{creating ? 'Create your account' : 'Welcome back'}</h1>
          {offline && <p className="error" role="alert">Cannot reach the Astrea backend server. Start it with <code>npm start</code> or <code>npm run dev</code> inside <code>astrea/</code>.</p>}
          {creating && <p className="muted">{firstRun ? 'This first account will be the administrator.' : 'An administrator will approve your access.'}</p>}
          {creating && <Field label="Full name" name="name" required maxLength="80" autoComplete="name" />}
          <Field label="Email" name="email" type="email" required autoComplete="email" />
          <div className="password">
            <Field label="Password" name="password" type={show ? 'text' : 'password'} required minLength="8" maxLength="128" autoComplete={creating ? 'new-password' : 'current-password'} />
            <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary big" disabled={busy}>{busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'}</button>
          <p>{creating ? <>Already registered? <a href="#/signin">Sign in</a></> : <>New here? <a href="#/signup">Create an account</a></>}</p>
        </motion.form>
      </div>
    </div>
  );
}
