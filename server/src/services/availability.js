import { Guesthouse, Registration } from '../models.js';
import { DAY } from '../validation.js';

const today = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
const size = (r) => r.members.length + 1;

export async function withStatus(g) {
  const d = today();
  let status = g.closed ? 'closed' : g.openTo && g.openTo <= d ? 'ended' : 'open';
  if (status === 'open' && g.capacity) {
    const now = await Registration.find({ guesthouse: g._id, status: { $ne: 'cancelled' }, checkIn: { $lte: d }, checkOut: { $gt: d } }).lean();
    if (now.reduce((a, r) => a + size(r), 0) >= g.capacity) status = 'full'; // 오늘만 만실
  }
  return { ...g, status };
}

// Unavailable reasons; return undefined if possible
export async function unavailable(d, except) {
  const g = await Guesthouse.findById(d.guesthouse).lean();
  if (g.closed || (g.openTo && g.openTo <= today())) return 'CLOSED';
  if ((g.openFrom && d.checkIn < g.openFrom) || (g.openTo && d.checkOut > g.openTo)) return 'PERIOD';
  if (!g.capacity) return;
  const rows = await Registration.find({
    guesthouse: g._id,
    _id: { $ne: except },
    status: { $ne: 'cancelled' },
    checkIn: { $lt: d.checkOut },
    checkOut: { $gt: d.checkIn },
  }).lean();
  for (let t = Date.parse(d.checkIn); t < Date.parse(d.checkOut); t += DAY) {
    const day = new Date(t).toISOString().slice(0, 10);
    const used = rows.reduce((a, r) => a + (r.checkIn <= day && day < r.checkOut ? size(r) : 0), 0);
    if (used + size(d) > g.capacity) return 'FULL';
  }
}

// Remaining seats for the next 42 days (left: null = no limit, 0 = unavailable)
export async function calendar(g) {
  const start = Date.parse(today());
  const rows = await Registration.find({ guesthouse: g._id, status: { $ne: 'cancelled' }, checkOut: { $gt: today() } }).lean();
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(start + i * DAY).toISOString().slice(0, 10);
    const off = g.closed || (g.openFrom && date < g.openFrom) || (g.openTo && date >= g.openTo);
    const used = rows.reduce((a, r) => a + (r.checkIn <= date && date < r.checkOut ? size(r) : 0), 0);
    return { date, left: off ? 0 : g.capacity ? Math.max(0, g.capacity - used) : null };
  });
}

// 동시 신청으로 정원을 넘지 않도록 순서대로 처리 (서버 1대 기준)
let tail = Promise.resolve();
export const queue = (fn) => (req, res, next) => (tail = tail.then(() => fn(req, res)).catch(next));
