import { Guesthouse } from '../models.js';
import { DAY } from '../validation.js';

export async function quote(d) {
  const g = await Guesthouse.findById(d.guesthouse).lean();
  if (!g?.price) return null;
  let sum = 0;
  for (let t = Date.parse(d.checkIn); t < Date.parse(d.checkOut); t += DAY)
    sum += [5, 6].includes(new Date(t).getUTCDay()) && g.weekendPrice ? g.weekendPrice : g.price;
  return sum * (d.members.length + 1);
}
