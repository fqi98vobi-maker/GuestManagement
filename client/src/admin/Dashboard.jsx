import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { today, nights } from '../utils.js';
import { T } from './i18n.js';
import { Houses, xlsx } from './shared.jsx';
import { Area, Columns, Donut, GuesthouseBars, SeriesTable } from './charts.jsx';

const shiftDate = (date, n) => new Date(Date.parse(date) + n * 86_400_000).toISOString().slice(0, 10);
const shift = (n) => shiftDate(today, n);
const shiftMonth = (month, n) => {
  const [year, value] = month.split('-').map(Number);
  return new Date(Date.UTC(year, value - 1 + n, 1)).toISOString().slice(0, 7);
};
const size = (r) => r.members.length + 1;
const total = (rows) => rows.reduce((a, r) => a + size(r), 0);
const PAGE_SIZE = 10;

const Card = ({ title, wide, description, children }) => (
  <div className={wide ? 'card wide' : 'card'}>
    <h3>{title}</h3>
    {description && <p className="chart-description">{description}</p>}
    {children}
  </div>
);

export function Dashboard({ l, list }) {
  const t = T[l];
  const [f, setF] = useState({ guesthouse: '', from: '', to: '' }),
    [data, setData] = useState(),
    [msg, setMsg] = useState(''),
    [boardPage, setBoardPage] = useState(0),
    [perfPage, setPerfPage] = useState(0);
  const changeFilter = (key, value) => {
    setF((current) => ({ ...current, [key]: value }));
    setBoardPage(0);
    setPerfPage(0);
  };
  useEffect(() => {
    let live = true; // 늦게 도착한 이전 응답은 버림
    let latest = 0;
    const refresh = () => {
      const request = ++latest;
      Promise.all([api('/admin/stats?' + new URLSearchParams(f)), api('/admin/registrations')]).then(
        ([s, all]) => {
          if (!live || request !== latest) return;
          setData({ s, all });
          setMsg('');
        },
        () => {
          if (live && request === latest) setMsg(t.err);
        },
      );
    };
    refresh();
    const timer = setInterval(refresh, 30_000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [f, t.err]);
  if (!data) return <p>{msg}</p>;
  const { s, all } = data;
  const name = (g) => g?.name[l] || g?.name.en || '?';
  const mine = all.filter((r) => r.status !== 'cancelled' && (!f.guesthouse || r.guesthouse?._id === f.guesthouse));
  const rows = mine.filter((r) => (!f.from || r.checkIn >= f.from) && (!f.to || r.checkIn <= f.to));
  const houses = list.filter((g) => !f.guesthouse || g._id === f.guesthouse);
  const latestCheckOut = mine.reduce((latest, r) => (r.checkOut > latest ? r.checkOut : latest), '');
  const earliestCheckIn = rows.reduce((earliest, r) => (r.checkIn < earliest ? r.checkIn : earliest), '');
  const boardStart = f.from || (f.to && f.to < today ? earliestCheckIn || f.to : today);
  const defaultEnd = latestCheckOut || shift(13);
  const boardEnd = f.to || (defaultEnd > boardStart ? defaultEnd : boardStart);
  const boardDayCount = Math.max(0, Math.floor((Date.parse(boardEnd) - Date.parse(boardStart)) / 86_400_000) + 1);
  const days = Array.from({ length: boardDayCount }, (_, i) => shiftDate(boardStart, i));
  const occupancy = new Map(houses.map((g) => [g._id, Array(days.length).fill(0)]));
  for (const r of mine) {
    const cells = occupancy.get(r.guesthouse?._id);
    if (!cells) continue;
    days.forEach((d, i) => {
      if (r.checkIn <= d && d < r.checkOut) cells[i] += size(r);
    });
  }
  const board = houses.map((g) => [g, occupancy.get(g._id)]);
  const peak = Math.max(1, ...board.flatMap((b) => b[1]));
  const checkIns = rows.map((r) => r.checkIn).sort();
  const seriesStart = f.from || checkIns[0] || f.to || '';
  const seriesEnd = f.to || checkIns[checkIns.length - 1] || seriesStart;
  const seriesDayCount =
    seriesStart && seriesEnd && seriesStart <= seriesEnd
      ? Math.floor((Date.parse(seriesEnd) - Date.parse(seriesStart)) / 86_400_000) + 1
      : 0;
  const daily = Array.from({ length: seriesDayCount }, (_, i) => {
    const date = shiftDate(seriesStart, i);
    return [date, s.daily[date] || 0];
  });
  const firstMonth = seriesStart?.slice(0, 7);
  const lastMonth = seriesEnd?.slice(0, 7);
  const monthCount =
    firstMonth && lastMonth && firstMonth <= lastMonth
      ? (Number(lastMonth.slice(0, 4)) - Number(firstMonth.slice(0, 4))) * 12 +
        Number(lastMonth.slice(5)) -
        Number(firstMonth.slice(5)) +
        1
      : 0;
  const monthly = Array.from({ length: monthCount }, (_, i) => {
    const month = shiftMonth(firstMonth, i);
    return [month, s.monthly[month] || 0];
  });
  const top = (o) => {
    const x = Object.entries(o).sort((a, b) => b[1] - a[1]);
    return x.length > 6 ? [...x.slice(0, 5), [t.other, x.slice(5).reduce((a, r) => a + r[1], 0)]] : x;
  };
  const byHouse = new Map(houses.map((g) => [g._id, []]));
  for (const r of rows) byHouse.get(r.guesthouse?._id)?.push(r);
  const perf = houses
    .map((g) => {
      const x = byHouse.get(g._id) || [];
      return { g, groups: x.length, guests: total(x), nights: x.reduce((a, r) => a + nights(r), 0) };
    })
    .filter((p) => p.groups > 0)
    .sort((a, b) => b.guests - a.guests);
  const guestHouseData = perf.map((p) => [name(p.g), p.guests, p.groups]);
  const visibleBoardPage = Math.min(boardPage, Math.max(0, Math.ceil(board.length / PAGE_SIZE) - 1));
  const visiblePerfPage = Math.min(perfPage, Math.max(0, Math.ceil(perf.length / PAGE_SIZE) - 1));
  const pageRows = (items, page) => {
    const pageItems = items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    return items.length > PAGE_SIZE
      ? [...pageItems, ...Array(Math.max(0, PAGE_SIZE - pageItems.length)).fill(null)]
      : pageItems;
  };
  const pager = (page, count, setPage) => {
    const pages = Math.ceil(count / PAGE_SIZE);
    if (pages <= 1) return null;
    return (
      <div className="dash-pagination" aria-label={l === 'en' ? 'Table pages' : '表格分页'}>
        <span>
          {t.showing} {page * PAGE_SIZE + 1}-{Math.min((page + 1) * PAGE_SIZE, count)} {t.of} {count}
        </span>
        <div className="dash-pagination-controls">
          <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>
            {t.previous}
          </button>
          <span>{page + 1} / {pages}</span>
          <button type="button" disabled={page + 1 === pages} onClick={() => setPage(page + 1)}>
            {t.next}
          </button>
        </div>
      </div>
    );
  };
  const money = (x) => `₩${x.toLocaleString()}`;
  const compactMoney = (x) =>
    x >= 1_000_000
      ? `₩${(x / 1_000_000).toFixed(1)}M`
      : x >= 1_000
        ? `₩${(x / 1_000).toFixed(1)}K`
        : money(x);
  const revenue = (x) => x.reduce((a, r) => a + (r.amount || 0), 0);
  const booked = rows.filter((r) => ['confirmed', 'checkedIn'].includes(r.status));
  const scoped = all.filter((r) => !f.guesthouse || r.guesthouse?._id === f.guesthouse);
  const limited = board.filter(([g]) => g.capacity);
  const seats = limited.reduce((a, [g]) => a + g.capacity * days.length, 0);
  const filled = limited.reduce((a, [, c]) => a + c.reduce((x, y) => x + y, 0), 0);
  const salesByMonth = new Map();
  for (const r of rows) {
    if (!['confirmed', 'checkedIn'].includes(r.status)) continue;
    const month = r.checkIn.slice(0, 7);
    salesByMonth.set(month, (salesByMonth.get(month) || 0) + (Number.isFinite(r.amount) ? r.amount : 0));
  }
  const sales = Array.from({ length: monthCount }, (_, i) => {
    const month = shiftMonth(firstMonth, i);
    return [month, salesByMonth.get(month) || 0];
  });
  const kpi = [
    [t.revenue, money(revenue(booked))],
    [t.waiting, money(revenue(rows.filter((r) => (r.status || 'pending') === 'pending')))],
    [t.occupancy(days.length), seats ? `${Math.round((filled / seats) * 100)}%` : '-'],
    [t.cancelRate, scoped.length ? `${Math.round((scoped.filter((r) => r.status === 'cancelled').length / scoped.length) * 100)}%` : '-'],
    [t.groups, s.groups],
    [t.guests, s.guests],
    [t.staying, s.staying],
    [t.upcoming, s.upcoming],
    [t.arrive, total(mine.filter((r) => r.checkIn === today))],
    [t.leave, total(mine.filter((r) => r.checkOut === today))],
    [t.avg, rows.length ? (rows.reduce((a, r) => a + nights(r), 0) / rows.length).toFixed(1) : 0],
  ];
  return (
    <section>
      <header className="page-heading">
        <div>
          <span className="eyebrow">Guesthouse Pro</span>
          <h1>{t.overview}</h1>
          <p>{t.overviewSub}</p>
        </div>
        <span className="data-live"><i />{l === 'en' ? 'Live overview' : '实时概览'}</span>
      </header>
      <p role="alert">{msg}</p>
      <div className="toolbar report-filters">
        <Houses all list={list} l={l} t={t} value={f.guesthouse} set={(v) => changeFilter('guesthouse', v)} />
        {['from', 'to'].map((k) => (
          <label key={k}>
            {t[k]}
            <input type="date" value={f[k]} onChange={(e) => changeFilter(k, e.target.value)} />
          </label>
        ))}
        <a className="cta" href={xlsx('stats', f)}>
          Excel
        </a>
      </div>
      <div className="kpis">
        {kpi.map(([k, v]) => (
          <div key={k}>
            <span>{k}</span>
            <b>{v}</b>
          </div>
        ))}
      </div>
      <div className="dash">
        <Card title={t.board(days[0] || '—', days[days.length - 1] || '—')} wide>
          <div className="scroll">
            <table className="board">
              <thead>
                <tr>
                  <th>{t.guesthouse}</th>
                  {days.map((d) => (
                    <th key={d}>{d.slice(5)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(!board.length || !days.length) && (
                  <tr>
                    <td colSpan={days.length + 1} className="table-empty">{t.none}</td>
                  </tr>
                )}
                {board.length > 0 &&
                  days.length > 0 &&
                  pageRows(board, visibleBoardPage).map((row, i) =>
                    row ? (
                      <tr key={row[0]._id}>
                        <td>{name(row[0])}</td>
                        {row[1].map((n, j) => (
                          <td key={days[j]} style={n ? { background: `rgb(76 141 255 / ${0.25 + (0.7 * n) / peak})` } : {}}>
                            {n || '·'}
                          </td>
                        ))}
                      </tr>
                    ) : (
                      <tr key={`board-placeholder-${i}`} className="dash-placeholder" aria-hidden="true">
                        <td colSpan={days.length + 1} />
                      </tr>
                    ),
                  )}
              </tbody>
            </table>
          </div>
          {pager(visibleBoardPage, board.length, setBoardPage)}
        </Card>
        <Card title={t.sales} wide description={t.salesHelp}>
          <Columns
            data={sales}
            color="#a78bfa"
            empty={t.none}
            label={(m) => m}
            valueLabel={money}
            displayValueLabel={compactMoney}
            tickLabel={compactMoney}
          />
          <SeriesTable
            data={sales}
            periodLabel={t.checkInMonth}
            countLabel={t.revenue}
            totalLabel={t.chartTotal}
            summary={t.exactData}
            formatValue={money}
          />
        </Card>
        <Card title={t.monthly} description={t.monthlyHelp}>
          <Area data={monthly} empty={t.none} />
          <SeriesTable
            data={monthly}
            periodLabel={t.chartPeriod}
            countLabel={t.guests}
            totalLabel={t.chartTotal}
            summary={t.exactData}
          />
        </Card>
        <Card title={t.houseGuests} description={t.houseGuestsHelp}>
          <GuesthouseBars
            data={guestHouseData}
            empty={t.none}
            totalLabel={t.totalGuests}
            groupsLabel={t.groupCount}
          />
        </Card>
        <Card title={t.daily} wide description={t.dailyHelp}>
          <Columns data={daily} empty={t.none} label={(d) => d} />
          <SeriesTable
            data={daily}
            periodLabel={t.chartPeriod}
            countLabel={t.guests}
            totalLabel={t.chartTotal}
            summary={t.exactData}
          />
        </Card>
        <Card title={t.age}>
          <Columns data={['0-19', '20-29', '30-39', '40-49', '50+'].map((k) => [k, s.age[k] || 0])} color="#2dd4bf" />
        </Card>
        <Card title={t.gender}>
          <Donut data={Object.entries(s.gender).map(([k, v]) => [t[k], v])} empty={t.none} />
        </Card>
        <Card title={t.nationality}>
          <Donut data={top(s.nationality)} empty={t.none} />
        </Card>
        <Card title={t.perf}>
          <div className="scroll">
            <table className="dash-performance">
              <thead>
                <tr>
                  {[t.guesthouse, t.groups, t.guests, t.avg, t.share].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {!perf.length && (
                  <tr>
                    <td colSpan={5} className="table-empty">{t.none}</td>
                  </tr>
                )}
                {perf.length > 0 &&
                  pageRows(perf, visiblePerfPage).map((p, i) =>
                    p ? (
                      <tr key={p.g._id}>
                        <td>{name(p.g)}</td>
                        <td>{p.groups}</td>
                        <td>{p.guests}</td>
                        <td>{p.groups ? (p.nights / p.groups).toFixed(1) : '-'}</td>
                        <td>{s.guests ? Math.round((p.guests / s.guests) * 100) : 0}%</td>
                      </tr>
                    ) : (
                      <tr key={`performance-placeholder-${i}`} className="dash-placeholder" aria-hidden="true">
                        <td colSpan={5} />
                      </tr>
                    ),
                  )}
              </tbody>
            </table>
          </div>
          {pager(visiblePerfPage, perf.length, setPerfPage)}
        </Card>
        <Card title={t.recent} wide>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[t.number, t.fullName, t.guesthouse, t.period, t.guests].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 8).map((r) => (
                  <tr key={r._id}>
                    <td>{r.number}</td>
                    <td>{r.representative.fullName}</td>
                    <td>{name(r.guesthouse)}</td>
                    <td>
                      {r.checkIn} ~ {r.checkOut}
                    </td>
                    <td>{size(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!rows.length && <p className="muted">{t.none}</p>}
        </Card>
      </div>
    </section>
  );
}
