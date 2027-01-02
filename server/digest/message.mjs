// Words of the Telegram message. Plain functions, so they can be tested without sending anything.
const str = v => v == null ? '' : String(v), https = u => /^https:\/\//.test(u || '');
const nice = d => d ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '';
const RANK = { strong: 0, good: 1, reach: 2 };
export const order = rows => [...rows].sort((a, b) => +!!b.data.kit - +!!a.data.kit || (RANK[a.data.tier] ?? 1) - (RANK[b.data.tier] ?? 1));
const days = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);

export function digest({ rows, due, today, morning, site }) {
  const out = [`${morning ? 'Morning' : 'Evening'} job scan, ${nice(today)}: ${rows.length} new ${rows.length === 1 ? 'role' : 'roles'}`, ''];
  rows.slice(0, 8).forEach((r, i) => out.push(`${i + 1}. ${r.data.company}: ${r.data.title}${r.data.tier === 'strong' ? ' (strong fit)' : ''}`,
    [str(r.data.city).split(',').slice(0, 2).join(','), r.data.exp, r.data.posted && 'posted ' + nice(r.data.posted)].filter(Boolean).join(', '), str(r.data.url), ''));
  if (rows.length > 8) out.push(`${rows.length - 8} more on your dashboard.`, '');
  if (due.length) {
    out.push(`Follow up today (${due.length}):`);
    due.slice(0, 6).forEach(d => { const n = d.data.appliedOn ? days(d.data.appliedOn, today) : 0; out.push(`- ${d.data.company}: ${d.data.title}${n > 0 ? `, applied ${n} ${n === 1 ? 'day' : 'days'} ago` : ''}`, `  ${site}#${d.id}`) });
    if (due.length > 6) out.push(`- and ${due.length - 6} more on your dashboard`);
    out.push('Heard back? Mark it Interview or Rejected there, so we learn which sources work.', '');
  }
  out.push(`Dashboard: ${site}`);
  return out.join('\n').slice(0, 4000);
}
/** Caption and buttons for a tailored resume. Telegram copies at most 256 characters from a button. */
export function kitNote(r, site) {
  const note = str(r.data.kit?.connect).trim(), keys = [];
  if (note && note.length <= 256) keys.push([{ text: 'Copy connection note', copy_text: { text: note } }]);
  const open = { text: 'People to ask for a referral', url: `${site}#${r.id}` };
  keys.push(https(r.data.url) ? [{ text: 'Open job', url: r.data.url }, open] : [open]);
  return { caption: [`${r.data.company}: ${r.data.title}`, note && `\nConnection note (add their name):\n${note}`].filter(Boolean).join('\n').slice(0, 1000), markup: { inline_keyboard: keys } };
}
