import 'dotenv/config';
import amqp from 'amqplib';
import { APPLICATION_CREATED_QUEUE, getAmqpUrl } from './config/rabbitmq.js';
import NotificationsService from './consumer/NotificationsService.js';
import MailSender from './consumer/MailSender.js';
import ApplicationListener from './consumer/ApplicationListener.js';

// Program terpisah dari API. Jalankan dengan: npm run start:consumer
const init = async () => {
  const listener = new ApplicationListener(new NotificationsService(), new MailSender());

  const connection = await amqp.connect(getAmqpUrl());
  connection.on('error', (error) => console.error('[RabbitMQ] connection error:', error.message));
  connection.on('close', () => {
    console.error('[RabbitMQ] koneksi tertutup, consumer berhenti');
    process.exit(1);
  });

  const channel = await connection.createChannel();
  channel.on('error', (error) => console.error('[RabbitMQ] channel error:', error.message));

  await channel.assertQueue(APPLICATION_CREATED_QUEUE, { durable: true });
  // Terima hingga 10 pesan sekaligus agar data setiap lamaran langsung diambil
  // dari database begitu pesan masuk (sebelum lamaran sempat dihapus). Pengiriman
  // emailnya sendiri tetap diantrekan satu per satu oleh MailSender.
  await channel.prefetch(10);

  await channel.consume(APPLICATION_CREATED_QUEUE, async (message) => {
    if (message === null) return; // consumer dibatalkan oleh server

    try {
      await listener.handle(message.content.toString());
      channel.ack(message);
    } catch (error) {
      console.error('[Consumer] gagal memproses pesan:', error.message);
      // requeue=false: pesan yang gagal tidak dikirim ulang terus-menerus
      channel.nack(message, false, false);
    }
  }, { noAck: false });

  console.log(`[Consumer] menunggu pesan pada queue "${APPLICATION_CREATED_QUEUE}"`);
};

init().catch((error) => {
  // AggregateError (misalnya ECONNREFUSED ke ::1 dan 127.0.0.1) punya message kosong
  const detail = error.message || error.code || error.errors?.map((e) => e.message).join('; ');
  console.error('[Consumer] gagal dijalankan:', detail);
  process.exit(1);
});
