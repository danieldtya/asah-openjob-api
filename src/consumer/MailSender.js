import nodemailer from 'nodemailer';

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// Jeda minimum antar-email. Layanan SMTP gratis (misalnya Mailtrap) membatasi
// jumlah email per detik, jadi email dikirim satu per satu dengan jeda.
const MIN_INTERVAL_MS = Number(process.env.MAIL_MIN_INTERVAL_MS) || 1500;
const MAX_RETRIES = 4;

// Error sementara yang layak dicoba ulang: batas kecepatan dan gangguan sementara
// (kode SMTP 421/450/451). Error lain (misalnya login salah) tidak dicoba ulang.
const isRetryable = (error) => [421, 450, 451].includes(error.responseCode)
  || /too many|rate limit/i.test(error.message);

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

    // antrean pengiriman: setiap email menunggu email sebelumnya selesai + jeda
    this._queue = Promise.resolve();
  }

  async _sendWithRetry(mail) {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this._transporter.sendMail(mail);
      } catch (error) {
        if (attempt > MAX_RETRIES || !isRetryable(error)) throw error;

        const delay = 2000 * 2 ** (attempt - 1); // 2, 4, 8, 16 detik
        console.warn(`[Mail] ditolak sementara oleh server SMTP (percobaan ${attempt}), coba lagi dalam ${delay / 1000} detik`);
        await sleep(delay);
      }
    }
  }

  sendApplicationNotification(detail) {
    const mail = this._buildApplicationMail(detail);

    const task = this._queue.then(() => this._sendWithRetry(mail));
    // email berikutnya tetap jalan walaupun email ini gagal, setelah jeda
    this._queue = task.catch(() => {}).then(() => sleep(MIN_INTERVAL_MS));
    return task;
  }

  _buildApplicationMail(detail) {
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

    return {
      from: this._from,
      to: detail.owner_email, // dikirim ke pemilik lowongan, bukan ke pelamar
      subject: `Lamaran baru: ${detail.job_title}`,
      text,
      html,
    };
  }
}
