import { Setting } from '../models.js';

// SMTP_URL을 설정한 경우에만 예약 상태 알림을 발송
const STATE = {
  pending: ['received, awaiting confirmation', '已收到，待确认'],
  confirmed: ['confirmed', '已确认'],
  checkedIn: ['checked in', '已入住'],
  cancelled: ['cancelled', '已取消'],
};

async function sender(override) {
  const configured =
    override === undefined
      ? (await Setting.findOne({ key: 'site' }).select('mailFrom').lean())?.mailFrom
      : override;
  return configured?.trim() || process.env.MAIL_FROM?.trim() || '';
}

export async function notify(r, status = r.status) {
  if (!process.env.SMTP_URL) return;
  try {
    const from = await sender();
    if (!from) return;
    const { default: mailer } = await import('nodemailer');
    const [en, zh] = STATE[status];
    await mailer.createTransport(process.env.SMTP_URL).sendMail({
      from,
      to: r.representative.email,
      subject: `${r.number} · ${en} / ${zh}`,
      text: `Registration ${r.number}: ${en}\n${r.checkIn} - ${r.checkOut}\n\n登记编号 ${r.number}：${zh}\n${r.checkIn} - ${r.checkOut}`,
    });
  } catch (e) {
    console.error('mail failed:', e.message);
  }
}
