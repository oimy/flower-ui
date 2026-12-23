import { WATCH_DURATION_SECONDS } from '@hooks/use-job-watch';
import { X, type LucideIcon } from 'lucide-react';

interface JobWatchButtonProps {
    icon: LucideIcon;
    watchingMessage: string;
    isWatching: boolean;
    remainingSeconds: number;
    onStart: () => void;
    onStop: () => void;
}

export default function JobWatchButton({
    icon: IdleIcon,
    watchingMessage,
    isWatching,
    remainingSeconds,
    onStart,
    onStop,
}: JobWatchButtonProps) {
    return (
        <>
            <button
                type="button"
                onClick={isWatching ? onStop : onStart}
                className="group inline-flex h-11 shrink-0 cursor-pointer items-center gap-2.5 rounded-full bg-linear-to-r from-[#dcebf3] to-[#e6f1e6] px-4 text-sm font-semibold text-[#3f5d70] transition hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(93,132,156,0.2)] active:translate-y-0 active:scale-95 motion-reduce:transform-none motion-reduce:transition-none"
            >
                <span className="relative grid h-7 w-7 place-items-center">
                    <svg viewBox="0 0 28 28" className="absolute inset-0 -rotate-90" aria-hidden="true">
                        <circle cx="14" cy="14" r="12" fill="none" stroke="#ffffff" strokeWidth="2.5" />
                        <circle
                            cx="14"
                            cy="14"
                            r="12"
                            fill="none"
                            stroke="#6f9db8"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            pathLength="1"
                            strokeDasharray="1 2"
                            strokeDashoffset={1 - remainingSeconds / WATCH_DURATION_SECONDS}
                            className={`transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none ${isWatching ? '' : 'opacity-0'}`}
                        />
                    </svg>
                    {isWatching ? (
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                        <IdleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                </span>
                {isWatching ? (
                    <span className="tabular-nums">{remainingSeconds}초 남음 · 멈추기</span>
                ) : (
                    `${WATCH_DURATION_SECONDS}초 동안 자동 업데이트`
                )}
            </button>
            <span className="sr-only" role="status">
                {isWatching ? watchingMessage : ''}
            </span>
        </>
    );
}
