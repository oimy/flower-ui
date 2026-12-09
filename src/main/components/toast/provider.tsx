import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { getSnapshot, subscribe, toast, type ToastItem, type ToastKind } from './toast-api';

const toastIcons: Record<ToastKind, string> = {
    debug: 'D',
    info: 'i',
    warn: '!',
    error: '×',
    success: '✓',
    fail: '!',
};

const kindClasses: Record<ToastKind, string> = {
    debug: '[--accent:#64748b]',
    info: '[--accent:#2563eb]',
    warn: '[--accent:#d97706]',
    error: '[--accent:#dc2626]',
    success: '[--accent:#16a34a]',
    fail: '[--accent:#dc2626]',
};

export function ToastProvider({ children }: { children: ReactNode }) {
    const currentItems = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

    return (
        <>
            {children}
            <div
                className="pointer-events-none fixed bottom-5 left-5 z-[2000] flex max-h-[calc(100vh-2.5rem)] w-[min(25rem,calc(100vw-2rem))] flex-col gap-3 overflow-y-auto max-[35rem]:bottom-auto max-[35rem]:left-3 max-[35rem]:right-3 max-[35rem]:top-3 max-[35rem]:max-h-[calc(100vh-1.5rem)] max-[35rem]:w-[calc(100vw-1.5rem)]"
                aria-label="알림"
            >
                {currentItems.map((item) => (
                    <ToastCard key={item.id} item={item} onDismiss={toast.dismiss} />
                ))}
            </div>
        </>
    );
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: number) => void }) {
    const [paused, setPaused] = useState(false);
    const remaining = useRef(item.duration);
    const handleDismiss = useCallback(() => onDismiss(item.id), [item.id, onDismiss]);

    useStateTimer(item.duration, paused, remaining, handleDismiss);

    return (
        <article
            className={`pointer-events-auto relative flex shrink-0 gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 pb-[18px] text-[#172033] shadow-[0_12px_32px_rgb(15_23_42_/_16%)] animate-toast-enter motion-reduce:animate-none ${kindClasses[item.kind]}`}
            role={item.kind === 'error' || item.kind === 'fail' ? 'alert' : 'status'}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onClick={handleDismiss}
        >
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--accent)_12%,white)] text-[0.9rem] font-bold text-[var(--accent)]" aria-hidden="true">
                {toastIcons[item.kind]}
            </span>
            <div className="min-w-0 flex-1">
                <div className="flex min-h-7 items-start justify-between gap-4 text-[0.9rem]">
                    <strong className="text-[var(--accent)]">{item.title}</strong>
                    <button
                        type="button"
                        className="-mr-[0.35rem] -mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-[0.3rem] bg-transparent text-xl leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
                        onClick={handleDismiss}
                        aria-label="알림 닫기"
                    >
                        ×
                    </button>
                </div>
                <p className="mt-0.5 mb-0 text-sm leading-[1.45] text-slate-600 [overflow-wrap:anywhere]">
                    {item.content == null ? '' : String(item.content)}
                </p>
                {Object.keys(item.record).length > 0 && <ObjectTable value={item.record} ancestors={[]} depth={0} />}
                {item.duration > 0 && (
                    <span
                        className={`absolute bottom-0 left-0 right-0 h-[3px] origin-left animate-toast-progress bg-[var(--accent)] opacity-[0.65] motion-reduce:animate-none ${
                            paused ? '[animation-play-state:paused]' : ''
                        }`}
                        style={{ animationDuration: `${item.duration}ms` }}
                    />
                )}
            </div>
        </article>
    );
}

function useStateTimer(duration: number, paused: boolean, remaining: { current: number }, onExpire: () => void) {
    useEffect(() => {
        if (duration <= 0 || paused || remaining.current <= 0) return;
        const startedAt = Date.now();
        const timeout = window.setTimeout(onExpire, remaining.current);
        return () => {
            window.clearTimeout(timeout);
            remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt));
        };
    }, [duration, onExpire, paused, remaining]);
}

function ObjectTable({ value, ancestors, depth }: { value: object; ancestors: object[]; depth: number }) {
    const entries = getEntries(value);

    return (
        <div className="mt-3 max-h-[15rem] overflow-auto rounded-[0.4rem] border border-slate-200">
            <table className="w-full border-collapse text-left text-xs [&_th]:w-[34%] [&_th]:bg-slate-50 [&_th]:font-semibold [&_th]:text-slate-600 [&_th]:text-left [&_td]:align-top [&_th]:align-top [&_td]:border-b [&_td]:border-slate-200 [&_th]:border-b [&_th]:border-slate-200 [&_td]:px-2 [&_td]:py-[0.4rem] [&_th]:px-2 [&_th]:py-[0.4rem] [&_tr:last-child_td]:border-b-0 [&_tr:last-child_th]:border-b-0 [&_td]:[overflow-wrap:anywhere] [&_th]:[overflow-wrap:anywhere]">
                <tbody>
                    {entries.length === 0 ? (
                        <tr>
                            <td colSpan={2} className="text-slate-400">
                                비어 있는 객체
                            </td>
                        </tr>
                    ) : (
                        entries.map(([key, entryValue]) => (
                            <tr key={key}>
                                <th scope="row">{key}</th>
                                <td>
                                    <ObjectValue
                                        value={entryValue}
                                        ancestors={[...ancestors, value]}
                                        depth={depth + 1}
                                    />
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}

function ObjectValue({ value, ancestors, depth }: { value: unknown; ancestors: object[]; depth: number }) {
    if (value === null) return <span className="text-slate-400">null</span>;
    if (value === undefined) return <span className="text-slate-400">undefined</span>;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{String(value)}</span>;
    }
    if (typeof value === 'bigint') return <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{value.toString()}</span>;
    if (typeof value === 'symbol' || typeof value === 'function') {
        return <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{String(value)}</span>;
    }
    if (value instanceof Date) return <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{value.toISOString()}</span>;
    if (ancestors.includes(value)) return <span className="text-slate-400">순환 참조</span>;
    if (depth >= 3) {
        return (
            <pre className="m-0 max-w-full whitespace-pre-wrap font-sans text-slate-600 [overflow-wrap:anywhere]">
                {safeStringify(value)}
            </pre>
        );
    }

    return <ObjectTable value={value} ancestors={ancestors} depth={depth} />;
}

function getEntries(value: object): [string, unknown][] {
    if (value instanceof Error) {
        return [
            ['name', value.name],
            ['message', value.message],
            ...(value.stack ? [['stack', value.stack] as [string, unknown]] : []),
        ];
    }
    if (value instanceof Map) return [...value.entries()].map(([key, entry]) => [String(key), entry]);
    if (value instanceof Set) return [['values', [...value]]];
    if (Array.isArray(value)) return value.map((entry, index) => [String(index), entry]);
    return Object.entries(value);
}

function safeStringify(value: unknown): string {
    const seen = new WeakSet<object>();
    return JSON.stringify(
        value,
        (_key, entry: unknown) => {
            if (typeof entry !== 'object' || entry === null) return entry;
            if (seen.has(entry)) return '[Circular]';
            seen.add(entry);
            return entry;
        },
        2,
    );
}
