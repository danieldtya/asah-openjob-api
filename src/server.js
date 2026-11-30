import 'dotenv/config';
import createApp from './app.js';

const host = process.env.HOST || 'localhost';
const port = Number(process.env.PORT) || 3000;

const app = createApp();

app.listen(port, host, () => {
  console.log(`Server berjalan pada http://${host}:${port}`);
});
