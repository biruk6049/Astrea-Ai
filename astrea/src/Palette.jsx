import { useState } from 'react';
import { FolderOpen } from 'lucide-react';
import { Modal } from './ui.jsx';

export default function Palette({ items, cases, onClose }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const all = [
    ...items.map(([id, label, Icon]) => ({ key: id, label, hint: 'Page', Icon })),
    ...cases.map((c) => ({ key: 'cases/' + c.id, label: c.title, hint: c.id, Icon: FolderOpen })),
  ];
  const found = all.filter((x) => `${x.label} ${x.hint}`.toLowerCase().includes(query.toLowerCase())).slice(0, 8);

  const open = (item) => { window.location.hash = '/' + item.key; onClose(); };
  const keys = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(i + 1, found.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
    if (e.key === 'Enter' && found[index]) { e.preventDefault(); open(found[index]); }
  };

  return (
    <Modal title="Search" onClose={onClose}>
      <input autoFocus value={query} onChange={(e) => { setQuery(e.target.value); setIndex(0); }} onKeyDown={keys} placeholder="Type a case number, title or page" aria-label="Search" />
      <ul className="results">
        {found.map((item, i) => (
          <li key={item.key}>
            <button className={i === index ? 'on' : ''} onMouseEnter={() => setIndex(i)} onClick={() => open(item)}>
              <item.Icon size={17} /><span>{item.label}</span><code>{item.hint}</code>
            </button>
          </li>
        ))}
        {found.length === 0 && <li className="muted">Nothing found.</li>}
      </ul>
    </Modal>
  );
}
