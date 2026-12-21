import amqp from 'amqplib';
import { getAmqpUrl } from '../config/rabbitmq.js';

export default class ProducerService {
  constructor() {
    this._channelPromise = null;
  }

  // Koneksi dan channel dibuat sekali lalu dipakai ulang (lebih hemat daripada
  // membuka koneksi baru setiap kali ada pesan). Jika koneksi putus, dibuat ulang.
  _getChannel() {
    if (!this._channelPromise) {
      this._channelPromise = (async () => {
        const connection = await amqp.connect(getAmqpUrl());
        connection.on('error', (error) => console.error('[RabbitMQ] connection error:', error.message));
        connection.on('close', () => { this._channelPromise = null; });

        const channel = await connection.createChannel();
        channel.on('error', (error) => console.error('[RabbitMQ] channel error:', error.message));
        channel.on('close', () => { this._channelPromise = null; });
        return channel;
      })().catch((error) => {
        this._channelPromise = null;
        throw error;
      });
    }
    return this._channelPromise;
  }

  async sendMessage(queue, message) {
    const channel = await this._getChannel();
    await channel.assertQueue(queue, { durable: true });
    channel.sendToQueue(queue, Buffer.from(JSON.stringify(message)), { persistent: true });
  }
}
