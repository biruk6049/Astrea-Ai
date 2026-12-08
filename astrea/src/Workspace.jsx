import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Activity as ActivityIcon, CalendarDays, FileText, FolderOpen, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, Settings as Cog, Sparkles, Users } from 'lucide-react';
import { api } from './api.js';
import { Logo, Mark, ThemeToggle, useToast } from './ui.jsx';
import Overview from './pages/Overview.jsx';
import Cases from './pages/Cases.jsx';
import Hearings from './pages/Hearings.jsx';
import Documents from './pages/Documents.jsx';
import Assistant from './pages/Assistant.jsx';
import Team from './pages/Team.jsx';
import ActivityPage from './pages/Activity.jsx';
import Settings from './pages/Settings.jsx';
import Palette from './Palette.jsx';

const NAV = [
  ['overview', 'Overview', LayoutDashboard, Overview],
  ['cases', 'Cases', FolderOpen, Cases],
  ['hearings', 'Calendar', CalendarDays, Hearings],
  ['documents', 'Records', FileText, Documents],
  ['assistant', 'Research desk', Sparkles, Assistant],
  ['activity', 'Activity', ActivityIcon, ActivityPage],
  ['team', 'Team', Users, Team],
  ['settings', 'Settings', Cog, Settings],
];

export default function Workspace({ user, route, onSignOut, onExpired, theme, toggle }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [menu, setMenu] = useState(false);
  const [slim, setSlim] = useState(false);
  const [palette, setPalette] = useState(false);

  const reload = useCallback(async () => {
    try {
      setData(await api('data'));
      setLoadError('');
    } catch (error) {
      if (error.status === 401 || error.status === 403) onExpired();
      else setLoadError(error.message);
    }
  }, [onExpired]);

  /** Runs one change on the server, reloads, and reports the result. Returns true on success. */
  const act = useCallback(async (path, method, body, message) => {
    try {
      await api(path, method, body);
      await reload();
      if (message) toast(message);
      return true;
    } catch (error) {
      toast(error.message, true);
      if (error.status === 401) onExpired();
      return false;
    }
  }, [reload, toast, onExpired]);

  useEffect(() => {
    reload();
    const timer = setInterval(reload, 20000);
    window.addEventListener('focus', reload);
    return () => { clearInterval(timer); window.removeEventListener('focus', reload); };
  }, [reload]);

  useEffect(() => {
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  useEffect(() => { setMenu(false); }, [route]);

  const items = useMemo(() => NAV.filter(([id]) => id !== 'team' || user.role === 'Admin'), [user.role]);
  const [name, param] = route.split('/');
  const current = items.find(([id]) => id === name) || items[0];
  const Page = current[3];

  return (
    <div className={'shell' + (slim ? ' slim' : '') + (menu ? ' open' : '')}>
      <aside className="side">
        <a className="brand" href="#/overview" aria-label="Astrea overview">{slim && !menu ? <Mark /> : <Logo />}</a>
        <nav aria-label="Workspace">
          {items.map(([id, label, Icon]) => (
            <a key={id} href={'#/' + id} aria-current={current[0] === id ? 'page' : undefined} title={label}>
              {current[0] === id && <motion.span layoutId="pill" className="pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <Icon size={19} /><span>{label}</span>
            </a>
          ))}
        </nav>
        <button className="collapse icon-btn" onClick={() => setSlim(!slim)} aria-label={slim ? 'Expand sidebar' : 'Collapse sidebar'}>
          {slim ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </aside>
      {menu && <button className="scrim" aria-label="Close menu" onClick={() => setMenu(false)} />}

      <div className="column">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setMenu(true)} aria-label="Open menu"><Menu size={20} /></button>
          <button className="search" onClick={() => setPalette(true)}><Search size={17} /><span>Search cases and pages</span><kbd>Ctrl K</kbd></button>
          <ThemeToggle theme={theme} toggle={toggle} />
          <div className="me">
            <span className="avatar" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span>
            <span><strong>{user.name}</strong><small>{user.role}</small></span>
          </div>
          <button className="icon-btn" onClick={onSignOut} aria-label="Sign out" title="Sign out"><LogOut size={18} /></button>
        </header>
        <main className="work">
          {loadError && <p className="banner" role="alert">{loadError}</p>}
          {!data ? <div className="skeletons">{[1, 2, 3, 4].map((i) => <div key={i} />)}</div> : (
            <AnimatePresence mode="wait">
              <motion.div key={route} className="page" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
                <Page data={data} user={user} act={act} param={param} reload={reload} />
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>
      {palette && data && <Palette items={items} cases={data.cases} onClose={() => setPalette(false)} />}
    </div>
  );
}
