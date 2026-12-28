export default function Person({ p, set, t, contact, errors = {} }) {
  const keys = ['fullName', ...(contact ? ['email', 'phone'] : []), 'age', 'gender', 'nationality'];
  return (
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
              placeholder={t.eg[k]}
              aria-invalid={!!errors[k]}
              maxLength="100"
              type={k === 'age' ? 'number' : k === 'email' ? 'email' : 'text'}
              min="0"
              max="120"
              value={p[k]}
              onChange={(e) => set({ ...p, [k]: e.target.value })}
            />
          )}
          {errors[k] && <em>{t.bad[k]}</em>}
        </label>
      ))}
    </div>
  );
}
