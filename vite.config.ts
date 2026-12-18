import tailwindcss from '@tailwindcss/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { defineConfig } from 'vite';
import svgr from 'vite-plugin-svgr';

export default defineConfig({
    plugins: [react(), svgr(), tailwindcss(), basicSsl()],
    server: {
        host: '0.0.0.0',
        port: 3421,
        allowedHosts: ['flower-local.soia.asia'],
        proxy: {
            '/edge': {
                target: 'http://localhost:30512',
                changeOrigin: true,
                secure: false,
            },
            '/api/flower/v1': {
                target: 'http://localhost:30512',
                changeOrigin: true,
                secure: false,
            },
        },
    },
    resolve: {
        alias: {
            '@css': resolve(import.meta.dirname, 'src/css'),
            '@assets': resolve(import.meta.dirname, 'src/assets'),
            '@apis': resolve(import.meta.dirname, 'src/main/apis'),
            '@components': resolve(import.meta.dirname, 'src/main/components'),
            '@hooks': resolve(import.meta.dirname, 'src/main/hooks'),
            '@pages': resolve(import.meta.dirname, 'src/main/pages'),
            '@utils': resolve(import.meta.dirname, 'src/main/utils'),
        },
    },
    css: {
        modules: {
            localsConvention: 'camelCase',
        },
    },
});
