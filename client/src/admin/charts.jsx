export const COLORS = ['#4c8dff', '#2dd4bf', '#f5b546', '#a78bfa', '#f472a0', '#94a3b8'];

export function Columns({
  data,
  color = COLORS[0],
  empty,
  label = (key) => key,
  valueLabel = (value) => `${value.toLocaleString()} guests`,
  displayValueLabel = (value) => value.toLocaleString(),
  tickLabel = (value) => value.toLocaleString(),
  showValues = true,
}) {
  if (!data.length) return <p className="muted">{empty}</p>;
  const max = Math.max(1, ...data.map((d) => d[1]));
  const ticks = max < 2 ? [max, 0] : [max, Math.round(max / 2), 0];
  return (
    <div className="columns-scroll">
      <div className="columns-frame" style={{ width: `max(100%, ${Math.max(164, data.length * 24 + 64)}px)` }}>
        <div className="columns-axis" aria-hidden="true">
          {ticks.map((value, i) => <span key={`${value}-${i}`}>{tickLabel(value)}</span>)}
        </div>
        <div className="columns" style={{ minWidth: `${Math.max(100, data.length * 24)}px` }}>
          {data.map(([k, v], i) => (
            <div key={k} title={`${label(k)}: ${valueLabel(v)}`}>
              <span>{showValues && data.length < 15 && v > 0 ? displayValueLabel(v) : ''}</span>
              <i style={{ height: `${(v / max) * 100}%`, background: color }} />
              <small>{data.length < 15 || i % 5 === 0 ? label(k) : ''}</small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Area({ data, empty }) {
  if (!data.length) return <p className="muted">{empty}</p>;
  const max = Math.max(1, ...data.map((d) => d[1]));
  const labelEvery = Math.max(1, Math.ceil(data.length / 12));
  const pts = data.map(([, v], i) => [
    data.length === 1 ? 330 : 58 + (i * 542) / (data.length - 1),
    160 - (v / max) * 140,
  ]);
  const line = pts.map((p) => p.join(',')).join(' ');
  const ticks = max < 2 ? [[max, 20], [0, 160]] : [[max, 20], [Math.round(max / 2), 90], [0, 160]];
  return (
    <svg viewBox="0 0 620 190" className="area" role="img" aria-label={data.map((d) => `${d[0]}: ${d[1]} guests`).join(', ')}>
      {ticks.map(([value, y], i) => (
        <g key={`${value}-${i}`}>
          <line x1="58" x2="600" y1={y} y2={y} />
          <text x="4" y={y + 3}>{value}</text>
        </g>
      ))}
      <polygon points={`58,160 ${line} 600,160`} />
      <polyline points={line} />
      {pts.map(([x, y], i) => (
        <g key={data[i][0]}>
          <title>{`${data[i][0]}: ${data[i][1]} guests`}</title>
          <circle cx={x} cy={y} r="3.5" />
          {data[i][1] > 0 && data.length <= 12 && <text x={x} y={y - 9}>{data[i][1]}</text>}
          {(i % labelEvery === 0 || i === data.length - 1) && (
            <text x={x} y="182">{data[i][0].replace('-', '.')}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function SeriesTable({
  data,
  periodLabel,
  countLabel,
  totalLabel,
  summary,
  formatValue = (value) => value.toLocaleString(),
}) {
  if (!data.length) return null;
  const total = data.reduce((sum, [, count]) => sum + count, 0);
  return (
    <details className="chart-details">
      <summary>{summary}</summary>
      <div className="chart-details-scroll">
        <table>
          <thead>
            <tr>
              <th>{periodLabel}</th>
              <th>{countLabel}</th>
            </tr>
          </thead>
          <tbody>
            {data.map(([period, count]) => (
              <tr key={period}>
                <td>{period}</td>
                <td>{formatValue(count)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th>{totalLabel}</th>
              <th>{formatValue(total)}</th>
            </tr>
          </tfoot>
        </table>
      </div>
    </details>
  );
}

export function GuesthouseBars({ data, empty, totalLabel, groupsLabel }) {
  const total = data.reduce((sum, [, guests]) => sum + guests, 0);
  if (!total) return <p className="muted">{empty}</p>;
  const max = Math.max(1, ...data.map(([, guests]) => guests));
  return (
    <div className="guesthouse-chart">
      <p className="chart-total">{totalLabel(total)}</p>
      <div className="guesthouse-bar-list">
        {data.map(([name, guests, groups]) => (
          <div className="guesthouse-bar" key={name} title={`${name}: ${guests} guests, ${groups} groups`}>
            <div className="guesthouse-bar-heading">
              <span>{name}</span>
              <b>{guests.toLocaleString()}</b>
            </div>
            <div className="guesthouse-bar-track">
              <i style={{ width: `${(guests / max) * 100}%` }} />
            </div>
            <small>
              {groupsLabel(groups)} · {Math.round((guests / total) * 100)}%
            </small>
          </div>
        ))}
      </div>
    </div>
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
