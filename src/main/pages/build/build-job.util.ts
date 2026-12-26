import { parseServerTimeMillis } from '@utils/server-time';

export function formatBuildDate(value: string | null): string {
    if (!value) return '-';
    const timeMs = parseServerTimeMillis(value);
    if (Number.isNaN(timeMs)) return value;
    return new Intl.DateTimeFormat('ko-KR', {
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(timeMs);
}

export function formatDuration(durationMs: number): string {
    const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) return `${hours}시간 ${minutes}분`;
    return minutes > 0 ? `${minutes}분 ${seconds}초` : `${seconds}초`;
}
