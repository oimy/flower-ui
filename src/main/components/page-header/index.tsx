import { RefreshCw, Sprout } from 'lucide-react';
import { Link } from 'react-router';

interface PageHeaderProps {
    title: string;
    isRefreshing?: boolean;
    /** 없으면 새로고침 버튼을 표시하지 않는다 */
    onRefresh?: () => void;
}

export default function PageHeader({ title, isRefreshing = false, onRefresh }: PageHeaderProps) {
    return (
        <header className="border-b border-[#e7ece3] bg-white/80">
            <div className="mx-auto flex max-w-295 items-center justify-between gap-4 px-5 py-5 sm:px-8">
                <div className="flex min-w-0 items-center gap-3 text-sm">
                    <Link to="/" className="flex items-center gap-3" aria-label="Flower 홈으로">
                        <Sprout className="h-6 w-6 text-[#738b6a]" aria-hidden="true" />
                        <span className="font-bold tracking-tight">Flower</span>
                    </Link>
                    <span className="text-[#666b64]" aria-hidden="true">
                        /
                    </span>
                    <span className="truncate font-semibold text-[#626c5c]">{title}</span>
                </div>
                {onRefresh && (
                    <button
                        type="button"
                        onClick={onRefresh}
                        disabled={isRefreshing}
                        className="inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold text-[#636b5f] transition hover:bg-[#eff3eb] disabled:opacity-50"
                    >
                        <RefreshCw
                            className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin motion-reduce:animate-none' : ''}`}
                            aria-hidden="true"
                        />
                        새로고침
                    </button>
                )}
            </div>
        </header>
    );
}
