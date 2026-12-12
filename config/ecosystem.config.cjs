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
        '13000',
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
    },
    {
      name: 'wxa-gateway',
      cwd: root,
      script: path.join(root, 'scripts/platform-gateway.mjs'),
      interpreter: process.env.WXA_NODE_BINARY || process.execPath,
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      restart_delay: 2000,
      time: true,
      merge_logs: true,
      out_file: path.join(root, 'logs/pm2-gateway.out.log'),
      error_file: path.join(root, 'logs/pm2-gateway.error.log'),
      env: { WXA_PUBLIC_ORIGIN: 'https://47.242.209.41', WXA_TLS_PORT: '8443' }
    },
    {
      name: 'wxa-gateway-443',
      cwd: root,
      script: path.join(root, 'scripts/platform-gateway.mjs'),
      interpreter: process.env.WXA_NODE_BINARY || process.execPath,
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      restart_delay: 2000,
      time: true,
      merge_logs: true,
      out_file: path.join(root, 'logs/pm2-gateway-443.out.log'),
      error_file: path.join(root, 'logs/pm2-gateway-443.error.log'),
      env: { WXA_GATEWAY_PORT: '443', WXA_TLS_PORT: '8443', WXA_PUBLIC_ORIGIN: 'https://47.242.209.41' }
    },
    {
      name: 'wxa-https',
      cwd: root,
      script: '/usr/local/bin/caddy',
      interpreter: 'none',
      args: ['run', '--config', path.join(root, 'config/Caddyfile'), '--adapter', 'caddyfile'],
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      restart_delay: 2000,
      kill_timeout: 20000,
      time: true,
      out_file: path.join(root, 'logs/pm2-https.out.log'),
      error_file: path.join(root, 'logs/pm2-https.error.log'),
      env: {
        XDG_DATA_HOME: process.env.WXA_TLS_DATA_DIR || path.resolve(root, '../platform-tls/data'),
        XDG_CONFIG_HOME: process.env.WXA_TLS_CONFIG_DIR || path.resolve(root, '../platform-tls/config')
      }
    }
  ]
};
