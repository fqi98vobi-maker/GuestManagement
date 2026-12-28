import { nights, quote } from '../utils.js';

export default function Summary({ r, list, t, l }) {
  const g = list.find((x) => x._id === (r.guesthouse?._id || r.guesthouse));
  const count = r.members.length + 1;
  return (
    <div className="ticket">
      {r.number && (
        <p className="number">
          {t.no}
          <b>{r.number}</b>
          <span className="badge">{t.state[r.status || 'pending']}</span>
          <small>{t.date}: {new Date(r.createdAt).toLocaleDateString(l)}</small>
        </p>
      )}
      {r.representative.photo && <img className="shot" src={r.representative.photo} alt="" />}
      <h2>{g?.name[l] || g?.name.en}</h2>
      <dl className="facts">
        {[
          [t.in, r.checkIn],
          [t.out, r.checkOut],
          [t.nights, nights(r)],
          [t.total, count],
          [t.sum, r.amount ? `₩${r.amount.toLocaleString()}` : g?.price ? `₩${quote(g, r).toLocaleString()}` : t.ask],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {['fullName', 'age', 'gender', 'nationality'].map((k) => (
                <th key={k}>{t[k]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[r.representative, ...r.members].map((p, i) => (
              <tr key={i}>
                <td>{p.fullName}</td>
                <td>{p.age}</td>
                <td>{t[p.gender]}</td>
                <td>{p.nationality}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">
        {t.rep}: {r.representative.email} / {r.representative.phone}
      </p>
    </div>
  );
}
