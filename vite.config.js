import {defineConfig} from 'vite';
export default defineConfig({base:'./',build:{manifest:true,assetsInlineLimit:10000000,chunkSizeWarningLimit:6000}});
