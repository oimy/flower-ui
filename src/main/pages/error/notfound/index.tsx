import ThinkingFaceSvg from '@assets/icon/thinking-face.svg?react';

export default function NotFoundPage() {
    return (
        <section className="h-full">
            <article className="h-full flex flex-col flex-center gap-10">
                <p className="animate-shake">
                    <ThinkingFaceSvg width={256} />
                </p>
                <p className="text-2xl font-light pb-10">여기는 찾을 수 없어요</p>
                <p>
                    <a href="/auth/signin" className="text-blue-500 underline">
                        혹시 로그인 페이지를 찾으셨나요?
                    </a>
                </p>
            </article>
        </section>
    );
}
