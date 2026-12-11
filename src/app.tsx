import NotFoundPage from '@pages/error/notfound';
import { BrowserRouter, Route, Routes } from 'react-router';
import './css/app.scss';
import { ToastProvider } from './main/components/toast';
import Index from './main/pages';
import SigninPage from './main/pages/signin';
import { ROUTE_MILESTONES } from './routes.tsx';

function App() {
    return (
        <>
            <BrowserRouter>
                <Routes>
                    <Route path="/hello" element={<span>hello, flower!</span>} />
                    <Route
                        path="/auth/signin"
                        element={
                            <Index title={'Flower - 로그인'}>
                                <SigninPage />
                            </Index>
                        }
                    />
                    <Route
                        path="/error/notfound"
                        element={
                            <Index title={'페이지를 찾을 수 없습니다'}>
                                <NotFoundPage />
                            </Index>
                        }
                    />
                    {ROUTE_MILESTONES.map((route) => (
                        <Route
                            key={route.path}
                            path={route.path}
                            element={<Index title={route.title}>{route.page}</Index>}
                        />
                    ))}

                    <Route
                        path="*"
                        element={
                            <Index title={'페이지를 찾을 수 없습니다'}>
                                <NotFoundPage />
                            </Index>
                        }
                    />
                </Routes>
            </BrowserRouter>
            <ToastProvider>{null}</ToastProvider>
        </>
    );
}

export default App;
