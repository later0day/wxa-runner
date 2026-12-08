import { defineConfig } from 'vite';
import uni from '@dcloudio/vite-plugin-uni';
import wxaRunner from '@open-wxa/unplugin-wxa-runner/vite';

export default defineConfig({
  plugins: [uni(), ...(process.env.WXA_DOCS_PLUGIN === '1' ? [wxaRunner({ port: 0, host: '127.0.0.1' })] : [])]
});
