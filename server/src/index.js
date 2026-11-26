import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { createApp } from './app.js';

await connectDb();

const server = createApp().listen(env.port, env.host, () => {
  console.log(`aapkageet.in ready on http://${env.host}:${env.port}`);
  if (env.testPayments) console.log('TEST PAYMENTS ON: orders are paid with a fake payment window, no money is taken.');
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${env.port} is already used by another program (maybe another site). Set a free PORT in server/.env.`);
  } else {
    console.error(error);
  }
  process.exit(1);
});
