import nodemailer from 'nodemailer';

const formatDate = (date) => new Date(date).toLocaleString('id-ID', {
  dateStyle: 'long',
  timeStyle: 'short',
});

const escapeHtml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

export default class MailSender {
  constructor() {
    const port = Number(process.env.MAIL_PORT) || 587;
    this._transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port,
      secure: port === 465, // port 465 memakai TLS sejak awal koneksi
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASSWORD,
      },
    });
    this._from = process.env.MAIL_FROM || 'OpenJob <no-reply@openjob.app>';
  }

  sendApplicationNotification(detail) {
    const appliedAt = formatDate(detail.applied_at);

    const text = [
      `Halo ${detail.owner_name},`,
      '',
      `Ada lamaran baru untuk lowongan "${detail.job_title}" di ${detail.company_name}.`,
      '',
      `Nama pelamar   : ${detail.applicant_name}`,
      `Email pelamar  : ${detail.applicant_email}`,
      `Tanggal lamaran: ${appliedAt}`,
      '',
      'Salam,',
      'Tim OpenJob',
    ].join('\n');

    const html = `
      <p>Halo ${escapeHtml(detail.owner_name)},</p>
      <p>Ada lamaran baru untuk lowongan <strong>${escapeHtml(detail.job_title)}</strong>
         di ${escapeHtml(detail.company_name)}.</p>
      <table cellpadding="4">
        <tr><td>Nama pelamar</td><td>${escapeHtml(detail.applicant_name)}</td></tr>
        <tr><td>Email pelamar</td><td>${escapeHtml(detail.applicant_email)}</td></tr>
        <tr><td>Tanggal lamaran</td><td>${escapeHtml(appliedAt)}</td></tr>
      </table>
      <p>Salam,<br>Tim OpenJob</p>`;

    return this._transporter.sendMail({
      from: this._from,
      to: detail.owner_email, // dikirim ke pemilik lowongan, bukan ke pelamar
      subject: `Lamaran baru: ${detail.job_title}`,
      text,
      html,
    });
  }
}
