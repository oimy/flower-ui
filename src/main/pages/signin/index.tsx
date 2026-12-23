import { postSignIn } from '@apis/auth/signin.api';
import type { Sign } from '@apis/auth/signin.model';
import LogoSvg from '@assets/logo.svg?react';
import useRequest from '@hooks/use-request';
import { useSessionStore } from '@hooks/use-session-store';
import { isAxiosError } from 'axios';
import { useState, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router';

type SignError = 'credentials' | 'unavailable';

const SIGN_ERROR_MESSAGES: Record<SignError, string> = {
    credentials: '사용자 이름 또는 비밀번호가 올바르지 않습니다.',
    unavailable: '로그인 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.',
};

function getSignError(error: unknown): SignError {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    return status !== undefined && status >= 400 && status < 500 ? 'credentials' : 'unavailable';
}

export default function SigninPage() {
    const navigate = useNavigate();
    const setSession = useSessionStore((state) => state.setSession);
    const [sign, setSign] = useState<Sign>({ username: '', password: '' });
    const [signError, setSignError] = useState<SignError | null>(null);
    const { fetch: fetchPostSignin, loading: isSigningIn } = useRequest(postSignIn);
    const hasCredentialsError = signError === 'credentials';

    const handleSignin = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSignError(null);
        try {
            const session = await fetchPostSignin({ body: sign });
            setSession(session);
            await navigate('/', { replace: true });
        } catch (error) {
            setSignError(getSignError(error));
        }
    };

    const handleChange = (field: keyof Sign, value: string) => {
        setSignError(null);
        setSign((current) => ({ ...current, [field]: value }));
    };

    return (
        <main className="flex min-h-full w-full flex-col items-center justify-center bg-linear-to-br from-[#eef4e8] via-[#fbfbf7] to-[#f8f2e9] px-5 py-10">
            <LogoSvg
                className="h-40 w-40 animate-logo-rotate motion-reduce:animate-none"
                viewBox="0 0 1444 1448"
                aria-hidden="true"
            />
            <h1 className="mt-8 text-2xl font-bold tracking-tight text-[#354132]">Flower 로그인</h1>
            <form className="mt-8 flex w-full max-w-80 flex-col gap-4" onSubmit={(event) => void handleSignin(event)}>
                <label className="text-sm font-medium text-[#52604d]">
                    사용자 이름
                    <input
                        className="mt-2 w-full rounded-xl border border-[#dfe7da] bg-white px-4 py-3.5 text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2] aria-invalid:border-[#cb8d82]"
                        type="text"
                        autoComplete="username"
                        value={sign.username}
                        onChange={(event) => handleChange('username', event.target.value)}
                        aria-invalid={hasCredentialsError}
                        required
                    />
                </label>
                <label className="text-sm font-medium text-[#52604d]">
                    비밀번호
                    <input
                        className="mt-2 w-full rounded-xl border border-[#dfe7da] bg-white px-4 py-3.5 text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2] aria-invalid:border-[#cb8d82]"
                        type="password"
                        autoComplete="current-password"
                        value={sign.password}
                        onChange={(event) => handleChange('password', event.target.value)}
                        aria-invalid={hasCredentialsError}
                        required
                    />
                </label>
                <button
                    className="mt-2 min-h-12 rounded-full bg-[#5f7952] px-5 font-semibold text-white transition hover:bg-[#4f6744] disabled:opacity-50"
                    type="submit"
                    disabled={isSigningIn || !sign.username || !sign.password}
                >
                    {isSigningIn ? '로그인 중...' : '로그인'}
                </button>
                <p className="min-h-5 text-center text-sm text-[#a3453f]" role="alert">
                    {signError && SIGN_ERROR_MESSAGES[signError]}
                </p>
            </form>
        </main>
    );
}
