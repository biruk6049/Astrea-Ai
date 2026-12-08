import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowRight, ArrowUp, CalendarCheck, FileSearch, FolderPlus, History, Menu, Plus, ShieldCheck, Sparkles, X } from 'lucide-react';
import { Logo, Mark, Reveal, Star, ThemeToggle } from '../ui.jsx';

const SECTIONS = [['features', 'Features'], ['demo', 'Try it'], ['flow', 'Workflow'], ['faq', 'FAQ']];
const FEATURES = [
  [FolderPlus, 'Case registry', 'One numbered record for each case, with parties, judge, priority and status. Drag cases across a board as they progress.', 'wide'],
  [CalendarCheck, 'Clash-safe calendar', 'The server refuses a booking when a room or judge is already taken.', ''],
  [FileSearch, 'Records with files', 'Attach documents to their case and search them in seconds.', ''],
  [ShieldCheck, 'Staff roles', 'Administrators approve each account. Clerks edit, judges review.', ''],
  [History, 'Activity trail', 'See who changed what, and when.', ''],
  [Sparkles, 'AI research desk', 'Summaries and drafts built from the selected case, for a person to check.', 'wide lime'],
];
const FLOW = [
  ['Register', 'A clerk opens the case and Astrea gives it a permanent number.'],
  ['Schedule', 'Hearings are booked by room, judge and duration, without double-booking.'],
  ['Prepare', 'Filings and evidence sit beside the case. The research desk drafts summaries.'],
  ['Decide', 'People make every decision. Astrea keeps the record of what happened.'],
];
const FAQ = [
  ['What is Astrea?', 'A court management workspace for registering cases, scheduling hearings, keeping records and preparing drafts.'],
  ['Does the AI decide cases?', 'No. It organises information and drafts text. It is instructed not to recommend verdicts or sentences, and its output must be reviewed.'],
  ['Who can see case data?', 'Only accounts that an administrator has approved. Judges can read, clerks can edit, and administrators also manage the team.'],
  ['Where is the data stored?', 'In a database on the server that runs Astrea. When you use the research desk, your question and the selected case are sent to Google Gemini API.'],
  ['How does a new staff member join?', 'They create an account, then an administrator assigns their role on the Team page.'],
  ['Can I export our cases?', 'Yes. The Cases page exports a CSV file that opens in spreadsheet software.'],
];
const ROOMS = ['Room 1', 'Room 2', 'Room 3'];
const SLOTS = ['09:00', '11:00', '14:00'];

const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

function ClashDemo() {
  const [booked, setBooked] = useState({ 'Room 1|09:00': 'Witness hearing', 'Room 2|14:00': 'Mediation' });
  const [message, setMessage] = useState('Pick any slot to book a sample hearing.');
  const [shake, setShake] = useState(null);

  function book(key) {
    const [room, slot] = key.split('|');
    if (booked[key]) {
      setShake(key);
      setMessage(`Clash blocked: ${room} is already booked at ${slot}.`);
      return;
    }
    setBooked({ ...booked, [key]: 'Your hearing' });
    setMessage(`Booked ${room} at ${slot}. Now try the same slot again.`);
  }

  return (
    <div className="demo">
      <div className="demo-grid">
        <span />
        {ROOMS.map((r) => <b key={r}>{r}</b>)}
        {SLOTS.map((slot) => [
          <b key={slot}>{slot}</b>,
          ...ROOMS.map((room) => {
            const key = `${room}|${slot}`;
            return (
              <motion.button key={key} className={'slot' + (booked[key] ? ' taken' : '')} onClick={() => book(key)}
                animate={shake === key ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }} onAnimationComplete={() => shake === key && setShake(null)}
                whileTap={{ scale: 0.95 }} aria-label={`${room} at ${slot}: ${booked[key] || 'free'}`}>
                {booked[key] || <Plus size={18} />}
              </motion.button>
            );
          }),
        ])}
      </div>
      <p role="status">{message}</p>
    </div>
  );
}

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <div className="faq">
      {FAQ.map(([q, a], i) => (
        <div key={q} className={'faq-item' + (open === i ? ' on' : '')}>
          <h3>
            <button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              {q}<motion.span animate={{ rotate: open === i ? 45 : 0 }}><Plus size={22} /></motion.span>
            </button>
          </h3>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                <p>{a}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

export default function Landing({ user, theme, toggle }) {
  const [menu, setMenu] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });
  const x = useSpring(useMotionValue(0), { stiffness: 90, damping: 18 });
  const y = useSpring(useMotionValue(0), { stiffness: 90, damping: 18 });
  const rotateY = useTransform(x, [-0.5, 0.5], [-9, 9]);
  const rotateX = useTransform(y, [-0.5, 0.5], [7, -7]);
  const flow = useRef(null);
  const { scrollYProgress: flowProgress } = useScroll({ target: flow, offset: ['start 75%', 'end 55%'] });

  const tilt = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - box.left) / box.width - 0.5);
    y.set((e.clientY - box.top) / box.height - 0.5);
  };
  const glow = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', e.clientX - box.left + 'px');
    e.currentTarget.style.setProperty('--y', e.clientY - box.top + 'px');
  };
  const enter = user ? '#/overview' : '#/signup';
  const enterLabel = user ? 'Open workspace' : 'Get started';

  return (
    <div className="landing">
      <motion.div className="progress" style={{ scaleX: progress }} />
      <header className="nav">
        <div className="wrap nav-row">
          <a href="#/" aria-label="Astrea home"><Logo /></a>
          <nav className={menu ? 'show' : ''}>
            {SECTIONS.map(([id, label]) => <button key={id} onClick={() => { setMenu(false); jump(id); }}>{label}</button>)}
            {!user && <a href="#/signin">Sign in</a>}
          </nav>
          <div className="row">
            <ThemeToggle theme={theme} toggle={toggle} />
            <a className="btn lime nav-cta" href={enter}>{enterLabel}</a>
            <button className="icon-btn burger" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu}>{menu ? <X /> : <Menu />}</button>
          </div>
        </div>
      </header>

      <section className="hero" onMouseMove={glow}>
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <h1>
              {['Justice,', 'in clear', 'order.'].map((line, i) => (
                <motion.span key={line} className={'h-line' + (i === 2 ? ' accent' : '')} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12, duration: 0.6 }}>{line} </motion.span>
              ))}
            </h1>
            <p>Cases, hearings and records in one workspace, with an AI research desk that drafts while your people decide.</p>
            <div className="row">
              <motion.a whileHover={{ y: -3 }} className="btn lime big" href={enter}>{enterLabel}<ArrowRight size={19} /></motion.a>
              <button className="btn ghost big" onClick={() => jump('demo')}>Try the calendar</button>
            </div>
          </div>
          <div className="stage" onMouseMove={tilt} onMouseLeave={() => { x.set(0); y.set(0); }}>
            <motion.div className="gable" style={{ rotateX, rotateY }}>
              <Mark />
              <div className="board">
                <h2>Sample cause list</h2>
                {[['09:00', 'Witness hearing', 'Room 1'], ['11:00', 'Mention', 'Room 3'], ['14:00', 'Mediation', 'Room 2']].map(([t, p, r], i) => (
                  <motion.div className="line" key={t} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.18 }}>
                    <b>{t}</b><span>{p}</span><span>{r}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div>{[0, 1].map((n) => <span key={n}>{['Register', 'Schedule', 'Record', 'Search', 'Draft', 'Review'].map((w) => <i key={w}>{w}<Star /></i>)}</span>)}</div>
      </div>

      <section id="features" className="wrap section">
        <Reveal><h2 className="title">Everything the court day needs</h2></Reveal>
        <div className="bento">
          {FEATURES.map(([Icon, title, text, kind], i) => (
            <Reveal key={title} delay={(i % 3) * 0.08} className={'feature ' + kind} onMouseMove={glow}>
              <Icon size={30} strokeWidth={1.6} /><h3>{title}</h3><p>{text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="demo" className="band">
        <div className="wrap section demo-split">
          <Reveal><h2 className="title">Try to double-book a courtroom</h2><p>This is a small sample of the calendar. In the workspace, Astrea checks both the room and the judge.</p></Reveal>
          <Reveal delay={0.1}><ClashDemo /></Reveal>
        </div>
      </section>

      <section id="flow" className="wrap section">
        <Reveal><h2 className="title">From filing to decision</h2></Reveal>
        <ol className="flow" ref={flow}>
          <motion.span className="flow-bar" style={{ scaleY: flowProgress }} />
          {FLOW.map(([title, text], i) => (
            <li key={title}><Reveal><code>Step {i + 1}</code><h3>{title}</h3><p>{text}</p></Reveal></li>
          ))}
        </ol>
      </section>

      <section id="faq" className="wrap section faq-split">
        <Reveal><h2 className="title">Questions, answered</h2></Reveal>
        <Faq />
      </section>

      <section className="wrap">
        <Reveal className="cta">
          <div><h2>Bring order to your docket.</h2><p>Create the first account and you become the administrator.</p></div>
          <a className="btn primary big" href={enter}>{enterLabel}<ArrowRight size={19} /></a>
        </Reveal>
      </section>

      <footer className="foot">
        <div className="wrap">
          <div className="foot-top">
            <div><Logo /><p>Justice, in clear order.</p></div>
            <div className="foot-links">{SECTIONS.map(([id, label]) => <button key={id} onClick={() => jump(id)}>{label}</button>)}</div>
            <button className="icon-btn" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top"><ArrowUp size={19} /></button>
          </div>
          <div className="foot-bottom"><span>© {new Date().getFullYear()} Astrea</span><strong>Built by Hawaz</strong></div>
        </div>
      </footer>
    </div>
  );
}
