import { Router } from 'express';
import mongoose from 'mongoose';
import ExcelJS from 'exceljs';
import { Registration } from '../../models.js';
import { stats, kst } from '../../services/stats.js';

export const router = Router();

router.get('/stats', async (req, res) => res.json(await stats(req.query)));
const send = async (res, wb, name) => {
  res.attachment(name);
  await wb.xlsx.write(res);
  res.end();
};
const head = [
  'Number',
  'Guesthouse',
  'Registered',
  'Check-in',
  'Check-out',
  'Nights',
  'Total',
  'Role',
  'Name',
  'Email',
  'Phone',
  'Age',
  'Gender',
  'Nationality',
  'Status',
  'Amount (group)',
];
router.get('/export/registrations', async (req, res) => {
  const { guesthouse, from, to, ids, split } = req.query;
  const q = {};
  if (mongoose.isValidObjectId(guesthouse)) q.guesthouse = guesthouse;
  if (typeof ids === 'string' && ids)
    q._id = { $in: ids.split(',').filter((i) => mongoose.isValidObjectId(i)) };
  if (from || to) q.checkIn = { ...(from && { $gte: String(from) }), ...(to && { $lte: String(to) }) };
  const rows = await Registration.find(q).sort('checkIn').populate('guesthouse', 'name').lean();
  const wb = new ExcelJS.Workbook(),
    sheets = new Map();
  const sheet = (key, title) => {
    if (!sheets.has(key)) {
      const ws = wb.addWorksheet(title);
      ws.addRow(head).font = { bold: true };
      ws.columns.forEach((c) => {
        c.width = 18;
      });
      sheets.set(key, ws);
    }
    return sheets.get(key);
  };
  for (const r of rows) {
    const house = r.guesthouse?.name.en ?? '?';
    const title = `${sheets.size + 1} ${house}`.replace(/[\\/*?:\[\]]/g, ' ').slice(0, 31);
    const ws = split ? sheet(String(r.guesthouse?._id), title) : sheet('all', 'Registrations');
    [r.representative, ...r.members].forEach((p, i) =>
      ws.addRow([
        r.number,
        house,
        kst(r.createdAt),
        r.checkIn,
        r.checkOut,
        (Date.parse(r.checkOut) - Date.parse(r.checkIn)) / 86_400_000,
        r.members.length + 1,
        i ? `Member ${i}` : 'Representative',
        p.fullName,
        p.email ?? '',
        p.phone ?? '',
        p.age,
        p.gender,
        p.nationality,
        r.status ?? 'pending',
        r.amount ?? '',
      ]),
    );
  }
  if (!rows.length) sheet('all', 'Registrations');
  await send(res, wb, 'registrations.xlsx');
});
router.get('/export/stats', async (req, res) => {
  const s = await stats(req.query),
    wb = new ExcelJS.Workbook(),
    ws = wb.addWorksheet('Statistics');
  ws.getColumn(1).width = 30;
  for (const [k, v] of Object.entries(s)) {
    if (typeof v === 'number') ws.addRow([k, v]);
    else {
      ws.addRow([]);
      ws.addRow([k]).font = { bold: true };
      Object.entries(v).forEach((r) => ws.addRow(r));
    }
  }
  await send(res, wb, 'statistics.xlsx');
});
