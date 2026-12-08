import { useState } from 'react';
import { motion } from 'motion/react';
import { Download, FileText, Plus, Search, Trash2, UploadCloud } from 'lucide-react';
import { DOC_TYPES, canEdit, day } from '../lib.js';
import { Empty, Field, Modal, Tag, formValues, useToast } from '../ui.jsx';

const toBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

export default function Documents({ data, user, act }) {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [file, setFile] = useState(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const edit = canEdit(user) && data.cases.length > 0;
  const shown = data.documents.filter((d) => `${d.name} ${d.case_id} ${d.type} ${d.summary} ${d.filename}`.toLowerCase().includes(query.toLowerCase()));

  function pick(next) {
    if (!next) return;
    if (next.size > 5 * 1024 * 1024) return toast('Files can be up to 5 MB.', true);
    setFile(next);
    setAdding(true);
  }
  const close = () => { setAdding(false); setFile(null); };

  async function submit(event) {
    const values = formValues(event);
    delete values.upload;
    setBusy(true);
    const attachment = file ? { filename: file.name, data: await toBase64(file) } : {};
    if (await act('documents', 'POST', { ...values, ...attachment }, 'Record added')) close();
    setBusy(false);
  }

  return (
    <>
      <header className="head">
        <div><h1>Records</h1><p>{data.documents.length} records</p></div>
        {edit && <button className="btn primary" onClick={() => setAdding(true)}><Plus size={18} />New record</button>}
      </header>
      {edit && (
        <label className={'drop' + (over ? ' over' : '')}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}>
          <UploadCloud size={30} /><strong>Drop a file here or choose one</strong><span>Up to 5 MB</span>
          <input type="file" className="sr" onChange={(e) => { pick(e.target.files[0]); e.target.value = ''; }} />
        </label>
      )}
      <label className="search-box"><Search size={17} /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search records" aria-label="Search records" /></label>
      {shown.length === 0 ? <div className="card"><Empty title="No records to show" /></div> : (
        <div className="files">
          {shown.map((d, i) => (
            <motion.article className="card file" key={d.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04 }}>
              <div className="row between"><FileText size={26} /><Tag value={d.type} /></div>
              <strong>{d.name}</strong>
              <p>{d.summary}</p>
              <a href={'#/cases/' + d.case_id}><code>{d.case_id}</code></a>
              <div className="row between">
                <small>{day(d.created)}{d.size != null && ` · ${Math.ceil(d.size / 1024)} KB`}</small>
                <span className="row">
                  {d.filename && <a className="icon-btn" href={`/api/documents/${d.id}/file`} aria-label={'Download ' + d.filename}><Download size={17} /></a>}
                  {canEdit(user) && <button className="icon-btn danger" aria-label={'Remove ' + d.name} onClick={() => window.confirm('Remove this record?') && act('documents/' + d.id, 'DELETE', {}, 'Record removed')}><Trash2 size={17} /></button>}
                </span>
              </div>
            </motion.article>
          ))}
        </div>
      )}
      {adding && (
        <Modal title="Add a record" onClose={close}>
          <form className="form" onSubmit={submit}>
            <div className="full"><Field label="Case" name="case_id" options={data.cases.map((c) => [c.id, `${c.id} · ${c.title}`])} /></div>
            <Field label="Name" name="name" required maxLength="160" defaultValue={file?.name} />
            <Field label="Type" name="type" options={DOC_TYPES} />
            <div className="full"><Field label="Summary" name="summary" area maxLength="1000" /></div>
            <p className="full muted">{file ? 'Attached: ' + file.name : 'No file attached.'}</p>
            <button className="btn primary full" disabled={busy}>{busy ? 'Saving…' : 'Save record'}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
