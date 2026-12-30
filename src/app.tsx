import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import AutoDeployWatcher from './main/components/auto-deploy-watcher';
import { ToastProvider } from './main/components/toast';
import Page from './main/pages';
import VaultAuthModal from './main/pages/vault/components/vault-auth.modal';

const HomePage = lazy(() => import('@pages/home'));
const AppPage = lazy(() => import('@pages/app'));
const BuildPage = lazy(() => import('@pages/build'));
const DeployPage = lazy(() => import('@pages/deploy'));
const VaultApplicationPage = lazy(() => import('@pages/vault/application'));
const TemplatePage = lazy(() => import('@pages/template'));
const SigninPage = lazy(() => import('@pages/signin'));
const NotFoundPage = lazy(() => import('@pages/error/notfound'));

interface PageRoute {
    title: string;
    path: string;
    page: ReactNode;
}

const PAGE_ROUTES: PageRoute[] = [
    { title: 'Flower - 홈', path: '/', page: <HomePage /> },
    { title: 'Flower - 애플리케이션', path: '/app', page: <AppPage /> },
    { title: 'Flower - 빌드', path: '/build', page: <BuildPage /> },
    { title: 'Flower - 배포', path: '/deploy', page: <DeployPage /> },
    { title: 'Flower - 시크릿', path: '/secret', page: <VaultApplicationPage /> },
    { title: 'Flower - 템플릿', path: '/template', page: <TemplatePage /> },
    { title: 'Flower - 로그인', path: '/auth/signin', page: <SigninPage /> },
    { title: '페이지를 찾을 수 없습니다', path: '*', page: <NotFoundPage /> },
];

function App() {
    return (
        <>
            <BrowserRouter>
                <Suspense fallback={null}>
                    <Routes>
                        {PAGE_ROUTES.map(({ title, path, page }) => (
                            <Route key={path} path={path} element={<Page title={title}>{page}</Page>} />
                        ))}
                    </Routes>
                </Suspense>
            </BrowserRouter>
            <ToastProvider>{null}</ToastProvider>
            <VaultAuthModal />
            <AutoDeployWatcher />
        </>
    );
}

export default App;
