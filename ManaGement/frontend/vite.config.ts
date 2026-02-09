import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

// https://vite.dev/config/
export default defineConfig({
    plugins: [vue()],
    resolve: {
        alias: {
            '@': resolve(__dirname, 'src')
        }
    },
    server: {
        port: 5173,
        host: true,
        open: true,
        proxy: {
            '/api': {
                target: 'http://localhost:51121',  // 匹配后端新端口
                changeOrigin: true
            },
            '/uploads': {
                target: 'http://localhost:51121',  // 匹配后端新端口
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
        chunkSizeWarningLimit: 1500,
        rollupOptions: {
            output: {
                manualChunks: {
                    'ant-design-vue': ['ant-design-vue', '@ant-design/icons-vue'],
                    'vue-vendor': ['vue', 'vue-router', 'pinia']
                }
            }
        }
    }
})
