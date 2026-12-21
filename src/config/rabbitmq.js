// Konfigurasi RabbitMQ untuk producer. Nama queue HARUS sama persis dengan
// yang dipakai proyek openjob_consumer.
export const APPLICATION_CREATED_QUEUE = 'applications:created';

export const getAmqpUrl = () => {
  if (process.env.AMQP_URL) return process.env.AMQP_URL;

  const host = process.env.RABBITMQ_HOST || 'localhost';
  const port = process.env.RABBITMQ_PORT || 5672;
  const user = encodeURIComponent(process.env.RABBITMQ_USER || 'guest');
  const password = encodeURIComponent(process.env.RABBITMQ_PASSWORD || 'guest');

  return `amqp://${user}:${password}@${host}:${port}`;
};
