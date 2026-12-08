import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUp, Copy } from 'lucide-react';
import { api } from '../api.js';
import { Field, Star, useToast } from '../ui.jsx';

const IDEAS = ['Summarise this case in five lines', 'What information is missing before a hearing?', 'Draft a neutral hearing notice with placeholders', 'Make a preparation checklist for the clerk'];

export default function Assistant({ data, param }) {
  const toast = useToast();
  const [caseId, setCaseId] = useState(data.cases.some((c) => c.id === param) ? param : '');
  const [question, setQuestion] = useState('');
  const [thread, setThread] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef(null);
  useEffect(() => { if (thread.length || busy) end.current?.scrollIntoView({ behavior: 'smooth' }); }, [thread, busy]);

  async function send(value) {
    const q = value.trim();
    if (!q || busy) return;
    setBusy(true);
    setError('');
    setQuestion('');
    try {
      const { answer } = await api('assistant', 'POST', { question: q, case_id: caseId });
      setThread((t) => [...t, { q, answer, caseId }]);
    } catch (err) {
      setQuestion(q);
      setError(err.message);
      toast(err.message, true);
    }
    setBusy(false);
  }
  const copy = (text) => navigator.clipboard.writeText(text).then(() => toast('Draft copied'), () => toast('Copy failed', true));

  return (
    <div className="chat">
      <header className="head">
        <div><h1>Research desk</h1><p>Each question is answered on its own. The question and selected case go to Google's Gemini API.</p></div>
        <Field label="Case context" value={caseId} onChange={(e) => setCaseId(e.target.value)} options={[['', 'No case selected'], ...data.cases.map((c) => [c.id, `${c.id} · ${c.title}`])]} />
      </header>
      <div className="messages" aria-live="polite">
        {thread.length === 0 && !busy && (
          <div className="chat-start">
            <Star className="big-star" /><h2>What should we prepare?</h2>
            <div className="ideas">{IDEAS.map((i) => <motion.button whileHover={{ y: -3 }} key={i} onClick={() => setQuestion(i)}>{i}</motion.button>)}</div>
          </div>
        )}
        {thread.map((m, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
            <p className="bubble you">{m.q}{m.caseId && <code>{m.caseId}</code>}</p>
            <div className="bubble ai"><Star /><p>{m.answer}</p><button className="icon-btn" onClick={() => copy(m.answer)} aria-label="Copy draft"><Copy size={16} /></button></div>
          </motion.div>
        ))}
        {busy && <p className="typing"><Star /> Preparing a draft…</p>}
        <div ref={end} />
      </div>
      {error && <p className="banner" role="alert">{error}</p>}
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send(question); }}>
        <textarea rows="2" value={question} maxLength="6000" aria-label="Your question" placeholder="Ask for a summary, checklist or draft"
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(question); } }} />
        <button className="send" disabled={busy || !question.trim()} aria-label="Send"><ArrowUp /></button>
      </form>
      <small className="muted">AI drafts can be wrong. Review before use.</small>
    </div>
  );
}
