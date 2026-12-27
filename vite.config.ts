import { defineConfig } from 'vite';
import ruby from 'vite-plugin-ruby';
import vue from '@vitejs/plugin-vue';
import { aliases } from './vite.shared';
import yaml from '@rollup/plugin-yaml';

export default defineConfig({
  plugins: [ruby(), vue(), yaml()],
  // KLIMABAZAR (tylko lokalny dev w Dockerze): proxy vite_ruby forwarduje Host kontenera
  // (np. "vite"), który Vite blokuje (allowedHosts → 403). Bez flagi {} = zero wpływu na prod.
  server:
    process.env.VITE_ALLOW_ALL_HOSTS === 'true' ? { allowedHosts: true } : {},
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
      },
    },
  },
  resolve: { alias: aliases },
});
