import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

// LoveLounge Admin Console (Cloudflare Pages: lovelounge-admin)
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@lovelounge/ui': resolve(__dirname, '../../packages/ui/src')
    }
  },
  server: {
    port: 5174,
    host: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true
      }
    }
  },
  preview: {
    port: 4174,
    host: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true
      }
    }
  },
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: `@use "@/styles/variables.scss" as *;`
      }
    }
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three'
          if (
            id.includes('node_modules/vue') ||
            id.includes('node_modules/@vue') ||
            id.includes('node_modules/vue-router') ||
            id.includes('node_modules/pinia')
          ) {
            return 'vue-vendor'
          }
          if (id.includes('node_modules/@ant-design')) {
            return 'antd-icons'
          }
          if (
            id.includes('node_modules/ant-design-vue/es/table') ||
            id.includes('node_modules/ant-design-vue/es/vc-table') ||
            id.includes('node_modules/ant-design-vue/es/tree') ||
            id.includes('node_modules/ant-design-vue/es/vc-tree') ||
            id.includes('node_modules/ant-design-vue/es/select') ||
            id.includes('node_modules/ant-design-vue/es/vc-select') ||
            id.includes('node_modules/ant-design-vue/es/vc-picker') ||
            id.includes('node_modules/ant-design-vue/es/form')
          ) {
            return 'antd-data'
          }
          if (id.includes('node_modules/ant-design-vue')) {
            return 'antd-core'
          }
        }
      }
    }
  }
})
