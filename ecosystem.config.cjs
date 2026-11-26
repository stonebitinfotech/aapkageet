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
      node_args: '--env-file=.env',
      env: { NODE_ENV: 'production' },
      instances: 1,
      max_memory_restart: '400M',
      time: true,
    },
  ],
};
