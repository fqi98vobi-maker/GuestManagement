import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { T } from './i18n.js';
import { LANGUAGES, isLanguage } from '../languages.js';

export function Settings({ l, theme, setTheme, notify }) {
  const [s, setS] = useState(),
    [msg, setMsg] = useState('');
  useEffect(() => {
    api('/admin/settings').then((d) =>
      setS({
        ...d,
        mailFrom: d.mailFrom || '',
        publicLang: isLanguage(d.publicLang) ? d.publicLang : 'en',
        adminLang: isLanguage(d.adminLang) ? d.adminLang : 'en',
        siteName: Object.fromEntries(LANGUAGES.map(({ code }) => [code, d.siteName?.[code] || ''])),
        intro: Object.fromEntries(LANGUAGES.map(({ code }) => [code, d.intro?.[code] || ''])),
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
      {LANGUAGES.map(({ code: k }) => (
        <label key={k}>
          {T[l].siteName} ({k})
          <input
            value={s.siteName[k]}
            onChange={(e) => setS({ ...s, siteName: { ...s.siteName, [k]: e.target.value } })}
          />
        </label>
      ))}
      {LANGUAGES.map(({ code: k }) => (
        <label key={k}>
          {T[l].homeIntroduction} ({k})
          <textarea value={s.intro[k]} onChange={(e) => setS({ ...s, intro: { ...s.intro, [k]: e.target.value } })} />
        </label>
      ))}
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
      {[
        ['publicLang', T[l].publicDefaultLanguage],
        ['adminLang', T[l].adminDefaultLanguage],
      ].map(([k, label]) => (
        <label key={k}>
          {label}
          <select value={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.value })}>
            {LANGUAGES.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
      ))}
      <button>{T[l].save}</button>
      <p role="status">{msg}</p>
      </form>
    </section>
  );
}
