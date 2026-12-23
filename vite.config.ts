import tailwindcss from '@tailwindcss/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';
import { resolve } from 'path';
import { defineConfig } from 'vite';
import svgr from 'vite-plugin-svgr';

export default defineConfig(({ mode }) => {
    const isMockMode = mode === 'mock';

    return {
        // 자체 서명 인증서에서는 브라우저가 msw의 서비스 워커를 등록하지 않으므로 mock 모드는 http로 실행한다
        plugins: [react(), svgr(), tailwindcss(), msw(), !isMockMode && basicSsl()],
        server: {
            host: '0.0.0.0',
            port: 3421,
            allowedHosts: ['flower-local.soia.asia'],
            // mock 모드에서는 어떤 요청도 실제 백엔드로 전달하지 않는다
            proxy: isMockMode
                ? undefined
                : {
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
    };
});
