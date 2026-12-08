export const TYPES = ['Criminal', 'Civil', 'Probate', 'Family', 'Appellate'];
export const STATUSES = ['Pending', 'Active', 'Under Review', 'Closed'];
export const PRIORITIES = ['High', 'Medium', 'Low'];
export const ROOMS = ['Courtroom 1', 'Courtroom 2', 'Courtroom 3'];
export const DOC_TYPES = ['Filing', 'Motion', 'Order', 'Evidence', 'Report'];

export const time = (s) => new Date(s).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
export const day = (s, options = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(s).toLocaleDateString('en-GB', options);
export const stamp = (s) => `${day(s)}, ${time(s)}`;
export const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
export const toInput = (s) => {
  const d = new Date(s);
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
export const canEdit = (user) => ['Admin', 'Clerk'].includes(user.role);

export function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** CSV with protection against spreadsheet formula injection. */
export function casesCsv(cases) {
  const columns = ['id', 'title', 'type', 'status', 'priority', 'judge', 'parties'];
  const cell = (v) => {
    const s = String(v ?? '');
    return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""') + '"';
  };
  return [columns, ...cases.map((c) => columns.map((k) => c[k]))].map((row) => row.map(cell).join(',')).join('\r\n');
}
