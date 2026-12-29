import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { T } from './i18n.js';

export function Settings({ l, theme, setTheme, notify }) {
  const [s, setS] = useState(),
    [msg, setMsg] = useState('');
  useEffect(() => {
    api('/admin/settings').then((d) =>
      setS({
        ...d,
        mailFrom: d.mailFrom || '',
        siteName: d.siteName || '',
        intro: d.intro || '',
      }),
    );
  }, []);
  if (!s) return null;
  const save = async (e) => {
    e.preventDefault();
    try {
      await api('/admin/settings', { method: 'PUT', body: s });
      const updated = await api('/admin/settings');
      setS({ ...s, ...updated });
      setMsg('');
      notify(T[l].saved);
    } catch {
      setMsg(T[l].err);
    }
  };
  return (
    <section className="settings-view">
      <header className="page-heading">
        <div>
          <span className="eyebrow">Guesthouse Pro</span>
          <h1>{T[l].settings}</h1>
          <p>{T[l].settingsSub}</p>
        </div>
      </header>
      <form onSubmit={save}>
      <label>
        {T[l].siteName}
        <input
          value={s.siteName}
          onChange={(e) => setS({ ...s, siteName: e.target.value })}
        />
      </label>
      <label>
        {T[l].homeIntroduction}
        <textarea value={s.intro} onChange={(e) => setS({ ...s, intro: e.target.value })} />
      </label>
      <label>
        {T[l].mailFrom}
        <input
          type="email"
          maxLength="254"
          value={s.mailFrom}
          onChange={(e) => setS({ ...s, mailFrom: e.target.value })}
        />
        <small>{T[l].mailFromHelp}</small>
      </label>
      <label>
        {T[l].theme}
        <select value={theme} onChange={(e) => setTheme(e.target.value)}>
          <option value="light">{T[l].themeLight}</option>
          <option value="dark">{T[l].themeDark}</option>
        </select>
        <small>{T[l].themeHelp}</small>
      </label>
      <button>{T[l].save}</button>
      <p role="status">{msg}</p>
      </form>
    </section>
  );
}
