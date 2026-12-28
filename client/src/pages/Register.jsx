import { useState } from 'react';
import { api } from '../api.js';
import { blank, today, nights, next, uid } from '../utils.js';
import Photo from '../components/Photo.jsx';
import Person from '../components/Person.jsx';
import Summary from '../components/Summary.jsx';

export default function Register({
  list,
  t,
  l,
  preset,
  trip,
  retentionDays = 0,
  onDone,
}) {
  const [f, setF] = useState({
    guesthouse: preset || trip.guesthouse || '',
    checkIn: trip.checkIn || '',
    checkOut: trip.checkOut || '',
    representative: { ...blank(), email: '', phone: '' },
    members: [],
  });
  const [review, setReview] = useState(false),
    [busy, setBusy] = useState(false),
    [msg, setMsg] = useState('');
  const [auth, setAuth] = useState(null),
    [q, setQ] = useState({ email: '', phone: '' });
  const [matches, setMatches] = useState([]);
  const [statusResult, setStatusResult] = useState(null);
  const [submissionId] = useState(uid);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState([]);
  const check = (p, contact) => ({
    fullName: !p.fullName.trim(),
    nationality: !p.nationality.trim(),
    age: p.age === '' || !Number.isInteger(Number(p.age)) || p.age < 0 || p.age > 120,
    ...(contact && {
      email: !/^\S+@\S+\.\S+$/.test(p.email.trim()),
      phone: p.phone.replace(/\D/g, '').length < 7,
    }),
  });
  const num = (p) => ({ ...p, age: Number(p.age) });
  async function send() {
    setBusy(true);
    setMsg('');
    try {
      const body = {
        ...f,
        representative: num(f.representative),
        members: f.members.map(num),
        submissionId,
        consent,
        auth,
      };
      onDone(await api('/registrations', { method: auth ? 'PUT' : 'POST', body }));
    } catch (e) {
      setMsg(
        e.message === 'DUPLICATE'
          ? t.dup
          : e.status === 429
            ? t.busy
            : t.why[e.message] || t.err,
      );
      setReview(false);
    }
    setBusy(false);
  }
  function selectRegistration(r) {
    setStatusResult(r);
    setF({
      guesthouse: r.guesthouse?._id || '',
      checkIn: r.checkIn,
      checkOut: r.checkOut,
      representative: r.representative,
      members: r.members,
    });
    setAuth({ number: r.number, email: r.representative.email, phone: r.representative.phone });
    setMatches([]);
    setMsg('');
  }
  async function load(e) {
    e.preventDefault();
    setAuth(null);
    setConsent(false);
    setMatches([]);
    setStatusResult(null);
    setMsg('');
    try {
      const found = await api('/registrations/lookup', { method: 'POST', body: q });
      if (found.length === 1) selectRegistration(found[0]);
      else setMatches(found);
    } catch (e) {
      setMsg(e.status === 404 ? t.none : e.status === 429 ? t.busy : t.err);
    }
  }
  const member = (i, v) => setF({ ...f, members: f.members.map((m, j) => (j === i ? v : m)) });
  if (review)
    return (
      <section className="panel registration-panel">
        <Summary r={f} list={list} t={t} l={l} />
        <button onClick={() => setReview(false)}>{t.back}</button>{' '}
        <button disabled={busy} onClick={send}>
          {t.send}
        </button>
      </section>
    );
  return (
    <section className="panel registration-panel">
      <h1>{t.reg}</h1>
      <p className="approval-note">{t.approvalNote}</p>
      {msg && <p role="alert">{msg}</p>}
      <section className="registration-privacy" aria-labelledby="registration-privacy-title">
        <h2 id="registration-privacy-title">{t.privacyTitle}</h2>
        <ul>
          <li><strong>{t.privacyDataTitle}:</strong> {t.privacyData}</li>
          <li><strong>{t.privacyUseTitle}:</strong> {t.privacyUse}</li>
          <li>{t.privacyRetention(retentionDays)}</li>
          <li>{t.privacyContact}</li>
        </ul>
      </section>
      <details className="registration-lookup" open>
        <summary>{t.find}</summary>
        {statusResult && (
          <div className="registration-status" role="status" aria-live="polite">
            <p className="registration-status-heading">
              <strong>{t.currentStatus}</strong>
              <span className={`badge ${statusResult.status || 'pending'}`}>
                {t.state[statusResult.status || 'pending']}
              </span>
            </p>
            <p>
              {t.no}: {statusResult.number} ·{' '}
              {statusResult.guesthouse?.name?.[l] || statusResult.guesthouse?.name?.en || t.gh} ·{' '}
              {t.in}: {statusResult.checkIn} · {t.out}: {statusResult.checkOut}
            </p>
            <p className="muted">{t.refreshStatus}</p>
          </div>
        )}
        <form onSubmit={load} className="grid">
          {['email', 'phone'].map((k) => (
            <label key={k}>
              {t[k]}
              <input required value={q[k]} onChange={(e) => setQ({ ...q, [k]: e.target.value })} />
            </label>
          ))}
          <button>{t.find}</button>
        </form>
        {matches.length > 1 && (
          <div className="registration-matches">
            <p>{t.chooseRegistration}</p>
            <ul>
              {matches.map((r) => (
                <li key={r._id}>
                  <div>
                    <strong>{r.guesthouse?.name?.[l] || r.guesthouse?.name?.en || t.gh}</strong>
                    <p>
                      {t.in}: {r.checkIn} · {t.out}: {r.checkOut}
                    </p>
                    <span className={`badge ${r.status || 'pending'}`}>
                      {t.state[r.status || 'pending']}
                    </span>
                  </div>
                  <button type="button" onClick={() => selectRegistration(r)}>
                    {t.loadRegistration}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </details>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const found = [check(f.representative, true), ...f.members.map((m) => check(m))];
          setErrors(found);
          const nightsOk = f.guesthouse && f.checkIn >= today && f.checkOut > f.checkIn && nights(f) <= 60;
          const ok = nightsOk && (auth || consent) && !found.some((x) => Object.values(x).some(Boolean));
          setMsg(
            ok
              ? ''
              : !nightsOk
                ? t.dates
                : !auth && !consent
                  ? t.needConsent
                  : t.err,
          );
          if (ok) setReview(true);
        }}
      >
        <h2>{t.rep}</h2>
        <Person
          contact
          errors={errors[0]}
          t={t}
          p={f.representative}
          set={(v) => setF((o) => ({ ...o, representative: v }))}
        />
        <Photo
          label={t.photo}
          remove={t.del}
          value={f.representative.photo}
          hint={t.imageHint}
          chooseLabel={t.chooseImage}
          dropLabel={t.dropImage}
          busyLabel={t.imageBusy}
          set={(photo) => setF((o) => ({ ...o, representative: { ...o.representative, photo } }))}
          onError={() => setMsg(t.err)}
        />
        {f.members.map((m, i) => (
          <fieldset className="member-field" key={i}>
            <legend>
              {t.mem} {i + 1}
            </legend>
            <Person errors={errors[i + 1]} t={t} p={m} set={(v) => member(i, v)} />
            <button
              type="button"
              onClick={() => setF({ ...f, members: f.members.filter((_, j) => j !== i) })}
            >
              {t.del}
            </button>
          </fieldset>
        ))}
        <button type="button" onClick={() => setF({ ...f, members: [...f.members, blank()] })}>
          {t.add}
        </button>
        <h2 className="form-section-heading">{t.stayDetails}</h2>
        <div className="grid">
          <label>
            {t.gh}
            <select
              required
              value={f.guesthouse}
              onChange={(e) => setF({ ...f, guesthouse: e.target.value })}
            >
              <option value="">-</option>
              {list.map((g) => (
                <option key={g._id} value={g._id} disabled={['closed', 'ended'].includes(g.status)}>
                  {g.name[l] || g.name.en} ({t[g.status]})
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.in}
            <input
              required
              type="date"
              min={today}
              value={f.checkIn}
              onChange={(e) => setF({ ...f, checkIn: e.target.value })}
            />
          </label>
          <label>
            {t.out}
            <input
              required
              type="date"
              min={next(f.checkIn || today)}
              value={f.checkOut}
              onChange={(e) => setF({ ...f, checkOut: e.target.value })}
            />
          </label>
        </div>
        <p className="booking-summary">
          {t.nights}: {nights(f)} / {t.total}: {f.members.length + 1}
        </p>
        {!auth && (
          <label className="consent">
            <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            {t.consent}
          </label>
        )}
        <button>{t.review}</button>
      </form>
    </section>
  );
}
