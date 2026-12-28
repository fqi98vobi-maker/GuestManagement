import mongoose from 'mongoose';
import { Registration } from '../models.js';

export const kst = (d) => new Date(+d + 9 * 3_600_000).toISOString().slice(0, 10);

export async function stats({ guesthouse, from, to }) {
  const q = mongoose.isValidObjectId(guesthouse) ? { guesthouse } : {};
  const all = await Registration.find({ ...q, status: { $ne: 'cancelled' } }).populate('guesthouse', 'name').lean();
  const today = kst(Date.now()),
    size = (r) => r.members.length + 1;
  const rows = all.filter((r) => (!from || r.checkIn >= from) && (!to || r.checkIn <= to));
  const add = (o, k, n) => {
    o[k] = (o[k] || 0) + n;
  };
  const out = {
    groups: rows.length,
    guests: 0,
    upcoming: 0,
    staying: 0,
    houseGroups: {},
    houseGuests: {},
    daily: {},
    monthly: {},
    nationality: {},
    gender: {},
    age: {},
  };
  for (const r of all) {
    if (r.checkIn > today) out.upcoming += size(r);
    else if (r.checkOut > today) out.staying += size(r);
  }
  for (const r of rows) {
    const house = r.guesthouse?.name.en ?? '?',
      date = kst(r.createdAt);
    out.guests += size(r);
    add(out.houseGroups, house, 1);
    add(out.houseGuests, house, size(r));
    add(out.daily, date, size(r));
    add(out.monthly, date.slice(0, 7), size(r));
    for (const p of [r.representative, ...r.members]) {
      add(out.nationality, p.nationality, 1);
      add(out.gender, p.gender, 1);
      add(
        out.age,
        p.age < 20 ? '0-19' : p.age < 30 ? '20-29' : p.age < 40 ? '30-39' : p.age < 50 ? '40-49' : '50+',
        1,
      );
    }
  }
  return out;
}
