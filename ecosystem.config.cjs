/*
 * PM2 process for this site only (other sites on the VPS keep their own processes).
 *   pm2 start ecosystem.config.cjs     first start
 *   pm2 restart aapkageet              after an update
 *   pm2 logs aapkageet                 logs
 * The port comes from server/.env (PORT).
 */
module.exports = {
  apps: [
    {
      name: 'aapkageet',
      cwd: './server',
      script: 'src/index.js',
      interpreter: 'node',
      node_args: '--env-file=.env',
      // fork mode: the app uses ES modules (cluster mode cannot load them)
      exec_mode: 'fork',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '400M',
      time: true,
    },
  ],
};
