export type ToastKind = 'debug' | 'info' | 'warn' | 'error' | 'success' | 'fail';
export type ToastContent = string | number | boolean | null | undefined | object;

export interface ToastOptions {
    title?: string;
    duration?: number;
}

export interface ToastApi {
    show: (kind: ToastKind, content: ToastContent, record?: object, options?: ToastOptions) => number;
    debug: (content: ToastContent, record?: object, options?: ToastOptions) => number;
    info: (content: ToastContent, record?: object, options?: ToastOptions) => number;
    warn: (content: ToastContent, record?: object, options?: ToastOptions) => number;
    error: (content: ToastContent, record?: object, options?: ToastOptions) => number;
    success: (content: ToastContent, record?: object, options?: ToastOptions) => number;
    fail: (content: ToastContent, record?: object, options?: ToastOptions) => number;
    dismiss: (id: number) => void;
    clear: () => void;
}

export interface ToastItem {
    id: number;
    kind: ToastKind;
    record: object;
    content: ToastContent;
    title: string;
    duration: number;
}

const MAX_TOASTS = 10;
const DEFAULT_DURATION = 5000;
const toastTitles: Record<ToastKind, string> = {
    debug: '디버그',
    info: '안내',
    warn: '주의',
    error: '오류',
    success: '완료',
    fail: '실패',
};

let items: ToastItem[] = [];
let nextId = 0;
const listeners = new Set<() => void>();

export function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function getSnapshot() {
    return items;
}

function notify() {
    listeners.forEach((listener) => listener());
}

function dismiss(id: number) {
    items = items.filter((item) => item.id !== id);
    notify();
}

function clear() {
    items = [];
    notify();
}

function show(kind: ToastKind, content: ToastContent, record: object = {}, options: ToastOptions = {}) {
    const id = ++nextId;
    items = [
        ...items,
        {
            id,
            kind,
            content,
            record: record,
            title: options.title ?? toastTitles[kind],
            duration: options.duration ?? DEFAULT_DURATION,
        },
    ].slice(-MAX_TOASTS);
    notify();
    return id;
}

export const toast: ToastApi = {
    show,
    debug: (content, record, options) => show('debug', content, record, options),
    info: (content, record, options) => show('info', content, record, options),
    warn: (content, record, options) => show('warn', content, record, options),
    error: (content, record, options) => show('error', content, record, options),
    success: (content, record, options) => show('success', content, record, options),
    fail: (content, record, options) => show('fail', content, record, options),
    dismiss,
    clear,
};
