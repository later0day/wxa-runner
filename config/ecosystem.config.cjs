const path = require('node:path');
const root = path.resolve(__dirname, '..');

module.exports = {
  apps: [
    {
      name: 'wxa-platform',
      cwd: root,
      script: path.join(root, 'packages/cli/bin/wxa-runner.js'),
      interpreter: process.env.WXA_NODE_BINARY || process.execPath,
      args: [
        'platform',
        path.join(root, 'config/app-catalog.json'),
        '--data-dir',
        process.env.WXA_PLATFORM_DATA_DIR || path.resolve(root, '../platform-data'),
        '--host',
        '127.0.0.1',
        '--port',
        '3000',
        '--baselib',
        '3.18.2',
        '--config',
        path.join(root, 'config/catalog-preview.json'),
        '--reports',
        path.join(root, 'logs/catalog/apps'),
        '--extension',
        '@open-wxa/wxa-inspector'
      ],
      exec_mode: 'fork',
      instances: 1,
      watch: false,
      autorestart: true,
      min_uptime: 10000,
      max_restarts: 20,
      restart_delay: 2000,
      kill_timeout: 20000,
      time: true,
      merge_logs: true,
      out_file: path.join(root, 'logs/pm2-platform.out.log'),
      error_file: path.join(root, 'logs/pm2-platform.error.log'),
      env: { NODE_ENV: 'production' }
    }
  ]
};
