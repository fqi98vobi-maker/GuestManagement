import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { T } from './i18n.js';
import { Houses, xlsx } from './shared.jsx';

export function Records({ l, list, guests, notify, refreshPendingCount }) {
  const t = T[l];
  const [rows, setRows] = useState([]),
    [q, setQ] = useState(''),
    [house, setHouse] = useState(''),
    [f, setF] = useState(null),
    [logs, setLogs] = useState([]),
    [ask, setAsk] = useState(''),
    [msg, setMsg] = useState(''),
    [bulkBusy, setBulkBusy] = useState(false);
  const [sel, setSel] = useState([]),
    [range, setRange] = useState({ from: '', to: '' }),
    [sheet, setSheet] = useState(null);
  const load = () => api('/admin/registrations').then(setRows, () => setMsg(t.err));
  useEffect(() => {
    load();
  }, []);
  const has = (...v) => v.join(' ').toLowerCase().includes(q.toLowerCase());
  const shown = rows.filter((r) => !house || r.guesthouse?._id === house);
  const matches = (r) =>
    has(r.number, r.representative.email, r.representative.phone, r.representative.fullName, ...r.members.map((m) => m.fullName));
  const registrationRows = shown.filter(matches);
  const pendingRows = registrationRows.filter((r) => (r.status || 'pending') === 'pending');
  const pendingSelected = pendingRows.filter((r) => sel.includes(r._id));
  const allPendingSelected = pendingRows.length > 0 && pendingRows.every((r) => sel.includes(r._id));
  function togglePendingSelection() {
    const ids = new Set(pendingRows.map((r) => r._id));
    setSel((current) =>
      allPendingSelected ? current.filter((id) => !ids.has(id)) : [...new Set([...current, ...ids])],
    );
  }
  const open = async (r) => {
    setMsg('');
    setLogs([]);
    setF({ ...r, guesthouse: r.guesthouse?._id });
    api(`/admin/registrations/${r._id}/logs`).then(setLogs, () => setMsg(t.err));
  };
  async function save(e) {
    e.preventDefault();
    const num = (p) => ({ ...p, age: Number(p.age) });
    try {
      await api(`/admin/registrations/${f._id}`, {
        method: 'PUT',
        body: { ...f, representative: num(f.representative), members: f.members.map(num) },
      });
      setF(null);
      setMsg('');
      await load();
      notify(t.registrationSaved);
    } catch (err) {
      setMsg(err.status === 409 ? t.dup : t.err);
    }
  }
  async function setStatus(id, status) {
    try {
      await api(`/admin/registrations/${id}/status`, { method: 'PATCH', body: { status } });
      setMsg('');
      await load();
      await refreshPendingCount();
      notify(
        status === 'confirmed'
          ? t.registrationConfirmed
          : status === 'cancelled'
            ? t.registrationCancelled
            : t.statusUpdated,
      );
    } catch (e) {
      setMsg(e.status === 409 ? t.dup : t.err);
    }
  }
  async function approveSelected() {
    const ids = pendingSelected.map((r) => r._id);
    if (!ids.length || bulkBusy) return;
    setBulkBusy(true);
    try {
      await api('/admin/registrations/bulk-confirm', { method: 'PATCH', body: { ids } });
      setSel((current) => current.filter((id) => !ids.includes(id)));
      setMsg('');
      await load();
      await refreshPendingCount();
      notify(t.bulkConfirmed(ids.length));
    } catch (e) {
      setMsg(e.status === 409 ? t.bulkConflict : t.err);
    } finally {
      setBulkBusy(false);
    }
  }
  async function remove(id) {
    if (ask !== id) return setAsk(id);
    try {
      await api(`/admin/registrations/${id}`, { method: 'DELETE' });
      setAsk('');
      setSel((s) => s.filter((x) => x !== id));
      await load();
      await refreshPendingCount();
      notify(t.registrationDeleted);
    } catch {
      setMsg(t.err);
    }
  }
  const person = (p, set, keys) => (
    <div className="grid">
      {keys.map((k) => (
        <label key={k}>
          {t[k]}
          {k === 'gender' ? (
            <select value={p[k]} onChange={(e) => set({ ...p, [k]: e.target.value })}>
              {['male', 'female', 'other'].map((g) => (
                <option key={g} value={g}>
                  {t[g]}
                </option>
              ))}
            </select>
          ) : (
            <input
              required
              type={k === 'age' ? 'number' : k === 'email' ? 'email' : 'text'}
              min="0"
              max="120"
              value={p[k]}
              onChange={(e) => set({ ...p, [k]: e.target.value })}
            />
          )}
        </label>
      ))}
    </div>
  );
  const base = ['fullName', 'age', 'gender', 'nationality'];

  if (sheet)
    return (
      <article className="print">
        <p className="noprint">
          <button onClick={() => print()}>{t.print}</button>{' '}
          <button onClick={() => setSheet(null)}>{t.cancel}</button>
        </p>
        <h2>{sheet.number}</h2>
        {sheet.representative.photo && <img className="shot" src={sheet.representative.photo} alt="" />}
        <p>
          {sheet.guesthouse?.name[l] || sheet.guesthouse?.name.en} · {sheet.checkIn} ~ {sheet.checkOut} ·{' '}
          {new Date(sheet.createdAt).toLocaleDateString(l)} · {t.guests}: {sheet.members.length + 1}
        </p>
        <table>
          <tbody>
            {[sheet.representative, ...sheet.members].map((p, i) => (
              <tr key={i}>
                <td>{p.fullName}</td>
                <td>{p.age}</td>
                <td>{t[p.gender]}</td>
                <td>{p.nationality}</td>
                <td>{p.email}</td>
                <td>{p.phone}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>
    );

  if (f)
    return (
      <form onSubmit={save}>
        <h2>{f.number}</h2>
        <p role="alert">{msg}</p>
        <Houses list={list} l={l} t={t} value={f.guesthouse} set={(v) => setF({ ...f, guesthouse: v })} />
        <div className="grid">
          {['checkIn', 'checkOut'].map((k) => (
            <label key={k}>
              {t[k]}
              <input
                type="date"
                required
                value={f[k]}
                onChange={(e) => setF({ ...f, [k]: e.target.value })}
              />
            </label>
          ))}
        </div>
        {person(f.representative, (v) => setF({ ...f, representative: v }), [
          'fullName',
          'email',
          'phone',
          'age',
          'gender',
          'nationality',
        ])}
        {f.representative.photo && <img className="shot" src={f.representative.photo} alt="" />}
        {f.members.map((m, i) => (
          <fieldset key={i}>
            {person(m, (v) => setF({ ...f, members: f.members.map((x, j) => (j === i ? v : x)) }), base)}
            <button
              type="button"
              onClick={() => setF({ ...f, members: f.members.filter((_, j) => j !== i) })}
            >
              {t.del}
            </button>
          </fieldset>
        ))}
        <button
          type="button"
          onClick={() =>
            setF({
              ...f,
              members: [...f.members, { fullName: '', age: '', gender: 'male', nationality: '' }],
            })
          }
        >
          {t.add}
        </button>
        <button>{t.save}</button>
        <button type="button" onClick={() => setF(null)}>
          {t.cancel}
        </button>
        <h3>{t.log}</h3>
        {logs.map((x) => (
          <details key={x._id}>
            <summary>
              {new Date(x.createdAt).toLocaleString(l)} · {x.admin?.name ?? t.guest}
            </summary>
            {x.changes.map((c) => (
              <pre key={c.field}>
                {c.field}: {JSON.stringify(c.before)} → {JSON.stringify(c.after)}
              </pre>
            ))}
          </details>
        ))}
      </form>
    );

  return (
    <section>
      <header className="page-heading">
        <div>
          <span className="eyebrow">Guesthouse Pro</span>
          <h1>{guests ? t.guests : t.registrations}</h1>
          <p>{guests ? t.guestsSub : t.registrationsSub}</p>
        </div>
      </header>
      <p role="alert">{msg}</p>
      <div className="grid records-filters">
        <input placeholder={t.search} value={q} onChange={(e) => setQ(e.target.value)} />
        <Houses all list={list} l={l} t={t} value={house} set={setHouse} />
      </div>
      {!guests && (
        <>
          <div className="grid">
            {['from', 'to'].map((k) => (
              <label key={k}>
                {t[k]}
                <input
                  type="date"
                  value={range[k]}
                  onChange={(e) => setRange({ ...range, [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <div className="records-actions">
            <div className="records-bulk-actions">
              <button type="button" disabled={!pendingRows.length || bulkBusy} onClick={togglePendingSelection}>
                {allPendingSelected ? t.deselectPending : t.selectPending} ({pendingRows.length})
              </button>
              {!!pendingSelected.length && (
                <button type="button" className="cta" disabled={bulkBusy} onClick={approveSelected}>
                  {t.approveSelected} ({pendingSelected.length})
                </button>
              )}
            </div>
            <p className="records-export-actions">
              <a className="cta" href={xlsx('registrations', { ...range, guesthouse: house })}>
                Excel
              </a>
              <a className="cta" href={xlsx('registrations', { ...range, guesthouse: house, split: 1 })}>
                {t.split}
              </a>
              {sel.length > 0 && (
                <a className="cta" href={xlsx('registrations', { ids: sel.join(',') })}>
                  {t.selected} ({sel.length})
                </a>
              )}
            </p>
          </div>
        </>
      )}
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {(guests
                ? [t.fullName, t.age, t.gender, t.nationality, t.number]
                : [t.number, t.guesthouse, t.fullName, t.period, t.manage]
              ).map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {guests
              ? shown.filter((r) => r.status !== 'cancelled').flatMap((r) =>
                  [r.representative, ...r.members].map(
                    (p, i) =>
                      has(p.fullName, p.nationality, p.email ?? '', p.phone ?? '', r.number) && (
                        <tr key={r._id + i}>
                          <td>{p.fullName}</td>
                          <td>{p.age}</td>
                          <td>{t[p.gender]}</td>
                          <td>{p.nationality}</td>
                          <td>
                            <button onClick={() => open(r)}>{r.number}</button>
                          </td>
                        </tr>
                      ),
                  ),
                )
              : registrationRows.map((r) => (
                    <tr key={r._id}>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={r.number}
                          checked={sel.includes(r._id)}
                          onChange={(e) =>
                            setSel((current) =>
                              e.target.checked
                                ? [...new Set([...current, r._id])]
                                : current.filter((x) => x !== r._id),
                            )
                          }
                        />{' '}
                        {r.number}
                      </td>
                      <td>{r.guesthouse?.name[l] || r.guesthouse?.name.en}</td>
                      <td>
                        {r.representative.fullName} (+{r.members.length})
                      </td>
                      <td>
                        {r.checkIn} ~ {r.checkOut}
                      </td>
                      <td>
                        <select aria-label={t.status} value={r.status || 'pending'} onChange={(e) => setStatus(r._id, e.target.value)}>
                          {Object.entries(t.state).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>{' '}
                        <button disabled={r.status === 'cancelled'} onClick={() => open(r)}>{t.edit}</button>{' '}
                        <button onClick={() => remove(r._id)}>{ask === r._id ? t.sure : t.del}</button>{' '}
                        <button onClick={() => setSheet(r)}>{t.print}</button>
                      </td>
                    </tr>
                  ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
