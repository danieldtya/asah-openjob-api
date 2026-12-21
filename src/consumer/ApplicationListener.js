export default class ApplicationListener {
  constructor(notificationsService, mailSender) {
    this._notificationsService = notificationsService;
    this._mailSender = mailSender;
  }

  // Dipanggil untuk setiap pesan dari queue. Jika selesai tanpa error, pesan
  // boleh di-ack; jika melempar error, pesan di-nack oleh consumer.js.
  async handle(content) {
    const { application_id: applicationId } = JSON.parse(content);

    const detail = await this._notificationsService.getApplicationNotification(applicationId);
    if (!detail) {
      // lamaran sudah dihapus sebelum sempat diproses: tidak ada yang perlu dikirim
      console.warn(`[Consumer] lamaran ${applicationId} tidak ditemukan, pesan dilewati`);
      return;
    }

    await this._mailSender.sendApplicationNotification(detail);
    console.log(`[Consumer] email notifikasi lamaran ${applicationId} terkirim ke ${detail.owner_email}`);
  }
}
