import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { useTheme } from './theme.js';
import { Mark } from './ui.jsx';
import Landing from './pages/Landing.jsx';
import Auth from './pages/Auth.jsx';
import Workspace from './Workspace.jsx';

const read = () => window.location.hash.replace(/^#\/?/, '');

export default function App() {
  const [route, setRoute] = useState(read);
  const [session, setSession] = useState(null);
  const [theme, toggle] = useTheme();

  const refresh = useCallback(() => api('session').then(setSession).catch(() => setSession({ user: null, offline: true })), []);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const change = () => { setRoute(read()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);

  const signedIn = async () => { await refresh(); window.location.hash = '/overview'; };
  const signOut = async () => {
    await api('signout', 'POST').catch(() => {});
    window.location.hash = '/';
    await refresh();
  };

  if (!session) return <div className="loading"><Mark /></div>;
  const { user } = session;
  const themeProps = { theme, toggle };
  if (!route) return <Landing user={user} {...themeProps} />;
  if (route === 'signin' || route === 'signup' || !user) {
    return <Auth key={route} mode={route === 'signup' ? 'signup' : 'signin'} firstRun={session.firstRun} offline={Boolean(session.offline)} onDone={signedIn} {...themeProps} />;
  }
  if (user.role === 'Pending') {
    return (
      <div className="loading">
        <div className="card center">
          <Mark />
          <h1>Waiting for approval</h1>
          <p>An administrator needs to give {user.email} a role before you can open the workspace.</p>
          <div className="row"><button className="btn primary" onClick={refresh}>Check again</button><button className="btn" onClick={signOut}>Sign out</button></div>
        </div>
      </div>
    );
  }
  return <Workspace key={user.id} user={user} route={route} onSignOut={signOut} onExpired={refresh} {...themeProps} />;
}
