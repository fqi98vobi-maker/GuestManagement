export const Houses = ({ list, l, t, value, set, all }) => (
  <select aria-label={t.guesthouse} value={value} onChange={(e) => set(e.target.value)}>
    {all && <option value="">{t.all}</option>}
    {list.map((g) => (
      <option key={g._id} value={g._id}>
        {g.name[l] || g.name.en}
      </option>
    ))}
  </select>
);

export const xlsx = (kind, q) =>
  `${import.meta.env.VITE_API_URL}/api/admin/export/${kind}?${new URLSearchParams(q)}`;
