const TIME_WITHOUT_ZONE_PATTERN = /T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

export function parseServerTimeMillis(serverTime: string): number {
    return Date.parse(TIME_WITHOUT_ZONE_PATTERN.test(serverTime) ? `${serverTime}Z` : serverTime);
}
