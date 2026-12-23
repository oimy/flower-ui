import ThinkingFaceSvg from '@assets/icon/thinking-face.svg?react';
import { Link } from 'react-router';

export default function NotFoundPage() {
    return (
        <main className="flex min-h-full flex-col items-center justify-center gap-8 px-5 py-10 text-center">
            <ThinkingFaceSvg className="h-auto w-48 animate-shake motion-reduce:animate-none" aria-hidden="true" />
            <h1 className="text-2xl font-semibold text-[#354132]">페이지를 찾을 수 없어요</h1>
            <div className="flex flex-wrap justify-center gap-3">
                <Link
                    to="/"
                    className="rounded-full bg-[#5f7952] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4f6744]"
                >
                    홈으로 가기
                </Link>
                <Link
                    to="/auth/signin"
                    className="rounded-full px-5 py-3 text-sm font-semibold text-[#52604d] transition hover:bg-[#eff3eb]"
                >
                    로그인하기
                </Link>
            </div>
        </main>
    );
}
