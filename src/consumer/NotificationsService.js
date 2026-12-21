import pool from '../db/pool.js';

export default class NotificationsService {
  // Satu query untuk semua data email: pelamar (applicant) dan pemilik lowongan
  // (owner) sama-sama berasal dari tabel users, jadi tabel users di-JOIN dua kali.
  // Pemilik lowongan = owner_id dari perusahaan yang membuka lowongan tersebut.
  async getApplicationNotification(applicationId) {
    const result = await pool.query({
      text: `
        SELECT a.id AS application_id,
               a.created_at AS applied_at,
               applicant.name AS applicant_name,
               applicant.email AS applicant_email,
               j.title AS job_title,
               c.name AS company_name,
               owner.name AS owner_name,
               owner.email AS owner_email
        FROM applications a
        JOIN users applicant ON applicant.id = a.user_id
        JOIN jobs j ON j.id = a.job_id
        JOIN companies c ON c.id = j.company_id
        JOIN users owner ON owner.id = c.owner_id
        WHERE a.id = $1`,
      values: [applicationId],
    });
    return result.rows[0] ?? null;
  }
}
