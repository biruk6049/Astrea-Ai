import { db, log, nextCaseId, now } from './db.js';
import { HttpError, oneOf, text } from './http.js';

const TYPES = ['Criminal', 'Civil', 'Probate', 'Family', 'Appellate'];
const STATUSES = ['Pending', 'Active', 'Under Review', 'Closed'];
const PRIORITIES = ['High', 'Medium', 'Low'];
const ROOMS = ['Courtroom 1', 'Courtroom 2', 'Courtroom 3'];
const DOC_TYPES = ['Filing', 'Motion', 'Order', 'Evidence', 'Report'];
const ROLES = ['Admin', 'Clerk', 'Judge', 'Pending'];

const allow = (user, ...roles) => {
  if (!roles.includes(user.role)) throw new HttpError(403, 'Your role does not allow this action.');
};
const findCase = (id) => {
  const row = db.prepare('SELECT * FROM cases WHERE id = ?').get(String(id));
  if (!row) throw new HttpError(404, 'Case not found.');
  return row;
};

export function snapshot(user) {
  return {
    cases: db.prepare('SELECT * FROM cases ORDER BY created DESC, id DESC').all(),
    hearings: db.prepare('SELECT * FROM hearings ORDER BY starts').all(),
    documents: db.prepare('SELECT id,case_id,name,type,summary,filename,size,created FROM documents ORDER BY id DESC').all(),
    activity: db.prepare('SELECT * FROM activity ORDER BY id DESC LIMIT 200').all(),
    users: user.role === 'Admin' ? db.prepare('SELECT id,name,email,role,created FROM users ORDER BY id').all() : [],
  };
}

function caseValues(body) {
  return [
    text(body.title, 'Title', 160), oneOf(body.type, TYPES, 'type'), oneOf(body.status, STATUSES, 'status'),
    oneOf(body.priority, PRIORITIES, 'priority'), text(body.judge, 'Judge', 80),
    text(body.parties, 'Parties', 300, false), text(body.notes, 'Notes', 4000, false),
  ];
}

function insertCase(values, sample = 0) {
  const id = nextCaseId();
  db.prepare('INSERT INTO cases (id,title,type,status,priority,judge,parties,notes,sample,created,updated) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, ...values, sample, now(), now());
  return id;
}

function hearingValues(body, ownId = 0) {
  const found = findCase(body.case_id);
  const starts = new Date(body.starts);
  if (Number.isNaN(starts.getTime())) throw new HttpError(400, 'Choose a date and time.');
  const minutes = Number(body.minutes);
  if (!Number.isInteger(minutes) || minutes < 15 || minutes > 480) throw new HttpError(400, 'Duration must be 15–480 minutes.');
  const room = oneOf(body.room, ROOMS, 'room');
  const judge = text(body.judge, 'Judge', 80);
  const end = starts.getTime() + minutes * 60000;
  const clash = db.prepare('SELECT * FROM hearings WHERE id != ?').all(ownId).find((h) => {
    const s = new Date(h.starts).getTime();
    return starts.getTime() < s + h.minutes * 60000 && s < end &&
      (h.room === room || h.judge.toLowerCase() === judge.toLowerCase());
  });
  if (clash) throw new HttpError(409, `Clash: ${clash.room === room ? room : judge} is already booked for ${clash.case_id} then.`);
  return [found.id, text(body.purpose, 'Purpose', 120), starts.toISOString(), minutes, room, judge];
}

export function cases(method, id, user, body) {
  if (method === 'POST') {
    allow(user, 'Admin', 'Clerk');
    const newId = insertCase(caseValues(body));
    log(user, 'Registered the case', newId);
    return { id: newId };
  }
  const row = findCase(id);
  if (method === 'PUT') {
    allow(user, 'Admin', 'Clerk');
    const values = caseValues({ ...row, ...body });
    db.prepare('UPDATE cases SET title=?,type=?,status=?,priority=?,judge=?,parties=?,notes=?,updated=? WHERE id=?').run(...values, now(), row.id);
    log(user, values[2] !== row.status ? `Moved status from ${row.status} to ${values[2]}` : 'Updated case details', row.id);
  } else if (method === 'DELETE') {
    allow(user, 'Admin');
    db.prepare('DELETE FROM cases WHERE id = ?').run(row.id);
    log(user, `Deleted the case "${row.title}"`, row.id);
  } else throw new HttpError(405, 'Not allowed.');
  return {};
}

export function hearings(method, id, user, body) {
  allow(user, 'Admin', 'Clerk');
  if (method === 'POST') {
    const v = hearingValues(body);
    db.prepare('INSERT INTO hearings (case_id,purpose,starts,minutes,room,judge) VALUES (?,?,?,?,?,?)').run(...v);
    log(user, `Scheduled: ${v[1]}`, v[0]);
    return {};
  }
  const row = db.prepare('SELECT * FROM hearings WHERE id = ?').get(Number(id));
  if (!row) throw new HttpError(404, 'Hearing not found.');
  if (method === 'PUT') {
    const v = hearingValues({ ...row, ...body }, row.id);
    db.prepare('UPDATE hearings SET case_id=?,purpose=?,starts=?,minutes=?,room=?,judge=? WHERE id=?').run(...v, row.id);
    log(user, `Rescheduled: ${v[1]}`, v[0]);
  } else if (method === 'DELETE') {
    db.prepare('DELETE FROM hearings WHERE id = ?').run(row.id);
    log(user, `Cancelled: ${row.purpose}`, row.case_id);
  } else throw new HttpError(405, 'Not allowed.');
  return {};
}

export function documents(method, id, user, body) {
  allow(user, 'Admin', 'Clerk');
  if (method === 'POST') {
    const found = findCase(body.case_id);
    const name = text(body.name, 'Name', 160);
    const content = body.data ? Buffer.from(String(body.data), 'base64') : null;
    if (content && content.length > 5 * 1024 * 1024) throw new HttpError(413, 'Files can be up to 5 MB.');
    db.prepare('INSERT INTO documents (case_id,name,type,summary,filename,mime,size,content,created) VALUES (?,?,?,?,?,?,?,?,?)').run(
      found.id, name, oneOf(body.type, DOC_TYPES, 'type'), text(body.summary, 'Summary', 1000, false),
      content ? text(body.filename, 'File name', 200) : null, content ? 'application/octet-stream' : null,
      content ? content.length : null, content, now());
    log(user, `Added record: ${name}`, found.id);
  } else if (method === 'DELETE') {
    const row = db.prepare('SELECT case_id,name FROM documents WHERE id = ?').get(Number(id));
    if (!row) throw new HttpError(404, 'Record not found.');
    db.prepare('DELETE FROM documents WHERE id = ?').run(Number(id));
    log(user, `Removed record: ${row.name}`, row.case_id);
  } else throw new HttpError(405, 'Not allowed.');
  return {};
}

export function users(method, id, user, body) {
  allow(user, 'Admin');
  if (method !== 'PUT') throw new HttpError(405, 'Not allowed.');
  if (Number(id) === user.id) throw new HttpError(400, 'You cannot change your own role.');
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(id));
  if (!target) throw new HttpError(404, 'User not found.');
  const role = oneOf(body.role, ROLES, 'role');
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, target.id);
  log(user, `Set ${target.name} to ${role}`);
  return {};
}

export function samples(method, id, user) {
  allow(user, 'Admin');
  if (method === 'DELETE') {
    db.prepare('DELETE FROM cases WHERE sample = 1').run();
    log(user, 'Removed sample data');
    return {};
  }
  if (method !== 'POST') throw new HttpError(405, 'Not allowed.');
  if (db.prepare('SELECT COUNT(*) n FROM cases').get().n) throw new HttpError(409, 'Sample data can only be added to an empty registry.');
  const rows = [
    ['Sample: State v. Example', 'Criminal', 'Active', 'High', 'Judge A. Example'],
    ['Sample: Blue Hill v. North Gate', 'Civil', 'Pending', 'Medium', 'Judge B. Example'],
    ['Sample: Estate of R. Example', 'Probate', 'Under Review', 'Low', 'Judge A. Example'],
    ['Sample: Family matter 14', 'Family', 'Active', 'Medium', 'Judge C. Example'],
    ['Sample: Appeal of a ruling', 'Appellate', 'Closed', 'Low', 'Judge B. Example'],
  ];
  const ids = rows.map((r) => insertCase([...r, 'Fictional parties', 'Fictional sample record.'], 1));
  [[0, 'Witness hearing', 0, 9, 0], [1, 'Preliminary hearing', 0, 14, 1], [2, 'Inventory review', 1, 10, 0], [3, 'Mediation', 2, 11, 2]]
    .forEach(([i, purpose, days, hour, room]) => {
      const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0);
      db.prepare('INSERT INTO hearings (case_id,purpose,starts,minutes,room,judge) VALUES (?,?,?,?,?,?)').run(ids[i], purpose, d.toISOString(), 60, ROOMS[room], rows[i][4]);
    });
  log(user, 'Loaded sample data');
  return {};
}
