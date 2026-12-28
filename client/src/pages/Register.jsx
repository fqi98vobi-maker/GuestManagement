import { useEffect, useRef, useState } from 'react';
import { api, url } from '../api.js';
import { blank, today, nights, next, uid } from '../utils.js';
import Photo from '../components/Photo.jsx';
import Person from '../components/Person.jsx';
import Summary from '../components/Summary.jsx';

const previous = (date) =>
  date && new Date(Date.parse(date) - 86_400_000).toISOString().slice(0, 10);
const defaultDates = (house) => {
  const checkIn = house?.openFrom && house.openFrom > today ? house.openFrom : today;
  if (
    house?.closed ||
    (house?.openTo && house.openTo <= today) ||
    (house?.openTo && checkIn >= house.openTo)
  )
    return { checkIn: '', checkOut: '' };
  return { checkIn, checkOut: next(checkIn) };
};

export default function Register({
  list,
  t,
  l,
  preset,
  trip,
  retentionDays = 0,
  onDone,
}) {
  const initialRegistration = () => {
    const guesthouse = preset || trip.guesthouse || '';
    const selected = list.find((g) => g._id === guesthouse);
    const checkIn = trip.checkIn || today;
    const dates = trip.checkIn || trip.checkOut
      ? { checkIn, checkOut: trip.checkOut || next(checkIn) }
      : selected
        ? defaultDates(selected)
        : { checkIn, checkOut: next(checkIn) };
    return {
      guesthouse,
      ...dates,
      representative: { ...blank(), email: '', phone: '' },
      members: [],
    };
  };
  const [f, setF] = useState(initialRegistration);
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
  const initializedHouses = useRef(new Set());
  const newRegistrationRef = useRef(null);
  const house = list.find((g) => g._id === f.guesthouse);
  const locked = !!auth && !!statusResult && statusResult.status !== 'pending';
  const minCheckIn = house?.openFrom && house.openFrom > today ? house.openFrom : today;
  const invalidPeriod = !!house?.openFrom && !!house?.openTo && house.openFrom >= house.openTo;
  const canPickDates = !!house && !house.closed && !(house.openTo && house.openTo <= today) && !invalidPeriod;
  const outsidePeriod = !!house && (
    (house.openFrom && f.checkIn < house.openFrom) ||
    (house.openTo && (f.checkIn >= house.openTo || f.checkOut > house.openTo))
  );
  const datesOk =
    canPickDates &&
    f.checkIn >= minCheckIn &&
    f.checkOut > f.checkIn &&
    !outsidePeriod &&
    nights(f) <= 60;

  function startNewRegistration() {
    setF(initialRegistration());
    setAuth(null);
    setQ({ email: '', phone: '' });
    setMatches([]);
    setStatusResult(null);
    setConsent(false);
    setErrors([]);
    setMsg('');
    setReview(false);
    newRegistrationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  useEffect(() => {
    if (
      !f.guesthouse ||
      !list.length ||
      auth ||
      trip.checkIn ||
      trip.checkOut ||
      initializedHouses.current.has(f.guesthouse)
    )
      return;
    const selected = list.find((g) => g._id === f.guesthouse);
    if (!selected) return;
    initializedHouses.current.add(f.guesthouse);
    setF((old) => ({ ...old, ...defaultDates(selected) }));
  }, [f.guesthouse, list, auth, trip.checkIn, trip.checkOut]);

  function changeHouse(id) {
    const selected = list.find((g) => g._id === id);
    if (selected) initializedHouses.current.add(id);
    setF((old) => ({ ...old, guesthouse: id, ...defaultDates(selected) }));
    setMsg('');
  }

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
      <section className="panel registration-panel registration-review">
        <header className="page-heading registration-review-heading">
          <div>
            <span className="eyebrow">Guesthouse Pro</span>
            <h1>{t.review}</h1>
            <p>{t.reviewIntro}</p>
          </div>
        </header>
        <div className="registration-review-card">
          <Summary r={f} list={list} t={t} l={l} />
        </div>
        <div className="registration-review-actions">
          <p>{t.reviewNote}</p>
          <button className="button-secondary" onClick={() => setReview(false)}>{t.back}</button>
          <button disabled={busy} onClick={send}>
            {t.send}
          </button>
        </div>
      </section>
    );
  return (
    <section className="panel registration-panel">
      <header className="registration-page-heading">
        <span className="eyebrow">{t.stayThoughtfully}</span>
        <h1>{t.reg}</h1>
        <p className="approval-note">{t.approvalNote}</p>
        <button
          className="button-secondary"
          type="button"
            onClick={startNewRegistration}
        >
          {t.startNewRegistration}
        </button>
      </header>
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
      <details className="registration-lookup">
        <summary>{t.lookupExisting}</summary>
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
      {locked && <p className="registration-lock-note" role="status">{t.registrationLocked}</p>}
      <form
        aria-labelledby="new-registration-title"
        className="registration-new"
        ref={newRegistrationRef}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const found = [check(f.representative, true), ...f.members.map((m) => check(m))];
          setErrors(found);
          const ok = datesOk && (auth || consent) && !found.some((x) => Object.values(x).some(Boolean));
          const message = !house
            ? t.dates
            : !canPickDates
              ? invalidPeriod
                ? t.periodDates
                : t.blocked
              : outsidePeriod
                ? t.periodDates
                : !datesOk
                  ? t.dates
                  : !auth && !consent
                    ? t.needConsent
                    : t.err;
          setMsg(ok ? '' : message);
          if (ok) setReview(true);
        }}
      >
        <h2 id="new-registration-title">{t.newRegistration}</h2>
        <p>{t.newRegistrationHint}</p>
        <fieldset className="registration-fields" aria-label={t.reg} disabled={locked}>
          <section className="registration-people-section">
            <fieldset className="registration-person-field">
              <legend>{t.rep}</legend>
              <Person
                contact
                errors={errors[0]}
                t={t}
                l={l}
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
            </fieldset>
            <div className="registration-members-section">
              {f.members.map((m, i) => (
                <fieldset className="member-field" key={i}>
                  <legend>
                    {t.mem} {i + 1}
                  </legend>
                  <button
                    className="member-remove button-quiet danger"
                    type="button"
                    aria-label={`${t.removeMember} ${i + 1}`}
                    onClick={() => setF({ ...f, members: f.members.filter((_, j) => j !== i) })}
                  >
                    {t.del}
                  </button>
                  <Person errors={errors[i + 1]} t={t} l={l} p={m} set={(v) => member(i, v)} />
                </fieldset>
              ))}
              <button type="button" onClick={() => setF({ ...f, members: [...f.members, blank()] })}>
                {t.add}
              </button>
            </div>
          </section>
          <section className="registration-stay-section">
            <h2>{t.stayDetails}</h2>
            <div className="registration-stay-layout">
              <div className="registration-stay-controls">
                <label>
                  {t.gh}
                  <select
                    required
                    value={f.guesthouse}
                    onChange={(e) => changeHouse(e.target.value)}
                  >
                    <option value="">-</option>
                    {list.map((g) => (
                      <option key={g._id} value={g._id} disabled={['closed', 'ended'].includes(g.status)}>
                        {g.name[l] || g.name.en} ({t[g.status]})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="registration-house-preview-container">
                <article className="registration-house-preview" key={house?._id || 'empty'} aria-live="polite">
                  {house ? (
                    <div className="registration-house-overview">
                      <img
                        className="registration-house-image"
                        src={url(house.coverPhoto) || '/stay-visuals/stay.svg'}
                        alt={house.name[l] || house.name.en}
                      />
                      <div className="registration-house-content">
                        <div className="registration-house-heading">
                          <span className={`badge ${house.status || 'open'}`}>{t[house.status || 'open']}</span>
                          <h3>{house.name[l] || house.name.en}</h3>
                        </div>
                        <dl className="registration-house-facts-list">
                          <div className="registration-house-price">
                            <dt>{t.price}</dt>
                            <dd>{house.price ? `₩${house.price.toLocaleString()}` : t.ask}</dd>
                          </div>
                          {house.weekendPrice > 0 && (
                            <div>
                              <dt>{t.weekend}</dt>
                              <dd>₩{house.weekendPrice.toLocaleString()}</dd>
                            </div>
                          )}
                          <div>
                            <dt>{t.capacity}</dt>
                            <dd>{house.capacity ? house.capacity : t.ask}</dd>
                          </div>
                          <div className="registration-house-period">
                            <dt>{t.period}</dt>
                            <dd className="registration-house-period-range">
                              {house.openFrom || house.openTo ? (
                                <>
                                  <time dateTime={house.openFrom || undefined}>{house.openFrom || t.fromToday}</time>
                                  <span className="registration-house-period-separator" aria-hidden="true">
                                    →
                                  </span>
                                  <time dateTime={house.openTo || undefined}>{house.openTo || t.noEndDate}</time>
                                </>
                              ) : (
                                t.always
                              )}
                            </dd>
                          </div>
                        </dl>
                        {(house.summary?.[l] || house.summary?.en || house.description?.[l] || house.description?.en) && (
                          <details className="registration-house-more">
                            <summary>{t.moreAbout}</summary>
                            {(house.summary?.[l] || house.summary?.en) && (
                              <p className="registration-house-summary">{house.summary?.[l] || house.summary?.en}</p>
                            )}
                            {(house.description?.[l] || house.description?.en) && (
                              <p>{house.description?.[l] || house.description?.en}</p>
                            )}
                          </details>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="registration-house-empty" aria-live="polite">
                      <img src="/stay-visuals/stay.svg" alt="" />
                      <p>{t.chooseHousePreview}</p>
                    </div>
                  )}
                </article>
              </div>
              <div className="registration-stay-dates">
                <div className="registration-date-fields">
                  <label>
                    {t.in}
                    <input
                      required
                      type="date"
                      min={minCheckIn}
                      max={house?.openTo ? previous(house.openTo) : undefined}
                      disabled={!canPickDates}
                      value={f.checkIn}
                      onChange={(e) => {
                        const value = e.target.value;
                        setF((old) => ({
                          ...old,
                          checkIn: value,
                          checkOut: old.checkOut > value ? old.checkOut : next(value),
                        }));
                      }}
                    />
                  </label>
                  <label>
                    {t.out}
                    <input
                      required
                      type="date"
                      min={next(f.checkIn || minCheckIn)}
                      max={house?.openTo || undefined}
                      disabled={!canPickDates || !f.checkIn}
                      value={f.checkOut}
                      onChange={(e) => setF((old) => ({ ...old, checkOut: e.target.value }))}
                    />
                  </label>
                </div>
                <p className="booking-summary">
                  {t.nights}: {nights(f)} / {t.total}: {f.members.length + 1}
                </p>
              </div>
            </div>
          </section>
          <div className="registration-submit-section">
            {!auth && (
              <label className="consent">
                <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                {t.consent}
              </label>
            )}
            <button disabled={locked}>{t.review}</button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
