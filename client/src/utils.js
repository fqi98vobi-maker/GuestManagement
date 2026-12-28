// randomUUID는 https/localhost에서만 동작
export const uid = () =>
  crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
// 서버 services/quote.js와 같은 규칙 (금·토는 주말 요금)
export const quote = (g, r) => {
  let sum = 0;
  for (let t = Date.parse(r.checkIn); t < Date.parse(r.checkOut); t += 86_400_000)
    sum += [5, 6].includes(new Date(t).getUTCDay()) && g.weekendPrice ? g.weekendPrice : g.price;
  return sum * (r.members.length + 1);
};
export const blank = () => ({ fullName: '', age: '', gender: 'male', nationality: '' });
export const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
export const nights = (f) => Math.max(0, (Date.parse(f.checkOut) - Date.parse(f.checkIn)) / 86_400_000) || 0;
export const next = (d) => d && new Date(Date.parse(d) + 86_400_000).toISOString().slice(0, 10);
