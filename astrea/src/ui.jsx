import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from 'motion/react';
import { Moon, Sun, X } from 'lucide-react';

const STAR = 'M50 2C51.5 13 55 16.5 66 18C55 19.5 51.5 23 50 34C48.5 23 45 19.5 34 18C45 16.5 48.5 13 50 2Z';
const WORD = ['M3 70L25 5L47 70', 'M45 5H13L5 13V27L13 35H37L45 43V57L37 65H3', 'M0 5H48M24 5V70',
  'M5 70V5H34L43 14V29L34 38H5M25 38L44 70', 'M45 5H5V65H45M5 35H37', 'M3 70L25 5L47 70'];

const MarkPaths = () => (
  <>
    <path fill="currentColor" d="M12 92L44 28L50 40L24 92ZM88 92L56 28L50 40L76 92Z" />
    <path fill="currentColor" d="M0 63H100V69H0ZM0 74H14A7 7 0 0 1 0 74ZM86 74H100A7 7 0 0 1 86 74Z" />
    <path className="star" d={STAR} />
  </>
);
export const Mark = ({ className = '' }) => <svg className={'mark ' + className} viewBox="0 0 100 96" aria-hidden="true"><MarkPaths /></svg>;
export const Logo = () => (
  <svg className="logo" viewBox="0 0 560 100" role="img" aria-label="Astrea">
    <MarkPaths />
    <g transform="translate(130 20) scale(1.07)" fill="none" stroke="currentColor" strokeWidth="10">
      {WORD.map((d, i) => <path key={i} transform={`translate(${i * 66} 0)`} d={d} />)}
    </g>
  </svg>
);
export const Star = ({ className = '' }) => <svg className={'spark ' + className} viewBox="34 2 32 32" aria-hidden="true"><path d={STAR} /></svg>;

export function ThemeToggle({ theme, toggle }) {
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  return (
    <button className="icon-btn" onClick={toggle} aria-label={label} title={label}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={theme} initial={{ rotate: -90, scale: 0 }} animate={{ rotate: 0, scale: 1 }} exit={{ rotate: 90, scale: 0 }} transition={{ duration: 0.18 }}>
          {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

export const Reveal = ({ children, delay = 0, className, ...rest }) => (
  <motion.div className={className} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55, delay, ease: [0.2, 0.7, 0.2, 1] }} {...rest}>
    {children}
  </motion.div>
);

export function CountUp({ value }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true });
  const still = useReducedMotion();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!seen) return undefined;
    if (still) { setShown(value); return undefined; }
    const run = animate(0, value, { duration: 0.8, onUpdate: (v) => setShown(Math.round(v)) });
    return () => run.stop();
  }, [value, seen, still]);
  return <span ref={ref}>{shown}</span>;
}

export const Tag = ({ value }) => <span className={'tag t-' + value.toLowerCase().replace(' ', '-')}>{value}</span>;

export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog ref={ref} className="modal" onClose={onClose} onCancel={onClose} aria-label={title}>
      <div className="modal-head"><h2>{title}</h2><button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
      {children}
    </dialog>
  );
}

export const Field = ({ label, options, area, ...props }) => (
  <label className="field">
    <span>{label}</span>
    {options ? (
      <select {...props}>
        {options.map((o) => {
          const [value, text] = Array.isArray(o) ? o : [o, o];
          return <option key={value} value={value}>{text}</option>;
        })}
      </select>
    ) : area ? <textarea rows="4" {...props} /> : <input {...props} />}
  </label>
);

export const Empty = ({ title, children }) => <div className="empty"><Mark /><h3>{title}</h3>{children}</div>;

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);
export function Toasts({ children }) {
  const [list, setList] = useState([]);
  const push = useRef((message, bad = false) => {
    const id = Math.random();
    setList((l) => [...l, { id, message, bad }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4500);
  }).current;
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts" role="status">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div key={t.id} className={'toast' + (t.bad ? ' bad' : '')} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}>
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export const formValues = (event) => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.target));
};
