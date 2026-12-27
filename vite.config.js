import {defineConfig} from 'vite';
export default defineConfig({
 assetsInclude:['**/*.glb'],
 // The stand-alone edition deliberately embeds all authored GLBs and the renderer.
 build:{chunkSizeWarningLimit:4200}
});
