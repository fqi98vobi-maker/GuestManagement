export const COLORS = ['#4c8dff', '#2dd4bf', '#f5b546', '#a78bfa', '#f472a0', '#94a3b8'];

export function Columns({ data, color = COLORS[0] }) {
  const max = Math.max(1, ...data.map((d) => d[1]));
  return (
    <div className="columns">
      {data.map(([k, v], i) => (
        <div key={k} title={`${k}: ${v}`}>
          <span>{data.length < 15 && v > 0 ? v : ''}</span>
          <i style={{ height: `${(v / max) * 100}%`, background: color }} />
          <small>{data.length < 15 || i % 5 === 0 ? k : ''}</small>
        </div>
      ))}
    </div>
  );
}

export function Area({ data }) {
  const max = Math.max(1, ...data.map((d) => d[1]));
  const pts = data.map(([, v], i) => [20 + (i * 560) / (data.length - 1), 160 - (v / max) * 140]);
  const line = pts.map((p) => p.join(',')).join(' ');
  return (
    <svg viewBox="0 0 600 190" className="area" role="img" aria-label={data.map((d) => d.join(' ')).join(', ')}>
      {[20, 90, 160].map((y) => (
        <line key={y} x1="20" x2="580" y1={y} y2={y} />
      ))}
      <polygon points={`20,160 ${line} 580,160`} />
      <polyline points={line} />
      {pts.map(([x, y], i) => (
        <g key={data[i][0]}>
          <circle cx={x} cy={y} r="3.5" />
          {data[i][1] > 0 && <text x={x} y={y - 9}>{data[i][1]}</text>}
          <text x={x} y="182">{data[i][0].slice(2).replace('-', '.')}</text>
        </g>
      ))}
    </svg>
  );
}

export function Donut({ data, empty }) {
  const sum = data.reduce((a, d) => a + d[1], 0);
  if (!sum) return <p className="muted">{empty}</p>;
  let at = 0;
  const stops = data.map(([, v], i) => `${COLORS[i % 6]} ${(at / sum) * 100}% ${((at += v) / sum) * 100}%`);
  return (
    <div className="donut">
      <div style={{ background: `conic-gradient(${stops})` }}>
        <b>{sum}</b>
      </div>
      <ul>
        {data.map(([k, v], i) => (
          <li key={k}>
            <i style={{ background: COLORS[i % 6] }} />
            {k}
            <b>{Math.round((v / sum) * 100)}%</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
