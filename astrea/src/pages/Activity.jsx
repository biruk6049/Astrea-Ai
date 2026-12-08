import { motion } from 'motion/react';
import { day, time } from '../lib.js';
import { Empty } from '../ui.jsx';

export default function Activity({ data }) {
  const days = [...new Set(data.activity.map((a) => day(a.at, { weekday: 'long', day: 'numeric', month: 'long' })))];
  return (
    <>
      <header className="head"><div><h1>Activity</h1><p>The latest {data.activity.length} changes</p></div></header>
      {data.activity.length === 0 && <Empty title="Nothing yet" />}
      {days.map((d) => (
        <section key={d}>
          <h2 className="muted">{d}</h2>
          <ol className="timeline">
            {data.activity.filter((a) => day(a.at, { weekday: 'long', day: 'numeric', month: 'long' }) === d).map((a) => (
              <motion.li key={a.id} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
                <code>{time(a.at)}</code><span><strong>{a.user}</strong> {a.action}{a.case_id && <> · <a href={'#/cases/' + a.case_id}>{a.case_id}</a></>}</span>
              </motion.li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
