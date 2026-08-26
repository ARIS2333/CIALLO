import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'


// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        options: resolve(__dirname, 'options.html'),
        youtubeMonitor: resolve(__dirname, 'src/content/youtubeMonitor.ts'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          // For content script, use a specific name without hash
          if (chunkInfo.name === 'youtubeMonitor') {
            return 'content/youtubeMonitor.js';
          }
          return 'assets/[name].[hash].js';
        },
        chunkFileNames: 'assets/[name].[hash].js',
        assetFileNames: 'assets/[name].[hash].[ext]'
      }
    }
  },
  publicDir: 'public'
})
