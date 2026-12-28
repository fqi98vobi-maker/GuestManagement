import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Calendar({ id, t }) {
  const [days, setDays] = useState([]);
  useEffect(() => {
    api(`/guesthouses/${id}/availability`).then(setDays, () => setDays([]));
  }, [id]);
  if (!days.length) return null;
  return (
    <>
      <h2>{t.left}</h2>
      <div className="calendar">
        {days.map((d) => (
          <div key={d.date} className={d.left === 0 ? 'off' : ''}>
            <small>{d.date.slice(5)}</small>
            <b>{d.left === 0 ? '–' : (d.left ?? '○')}</b>
          </div>
        ))}
      </div>
    </>
  );
}
