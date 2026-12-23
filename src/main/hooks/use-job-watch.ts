import type { JobStatus } from '@apis/app/job.model';
import { isActiveJob } from '@utils/job';
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';

export const WATCH_DURATION_SECONDS = 60;
const POLL_INTERVAL_MS = 3000;

interface JobWatchOptions<Job> {
    fetchJobs: () => Promise<Job[]>;
    onFinish: (job: Job) => void;
    onPollError: (error: unknown) => void;
}

interface JobWatch<Job> {
    jobs: Job[] | null;
    /** 화면을 처음 열었을 때 가장 최근이던 작업. 이보다 크면 화면을 연 뒤에 만든 작업이다. */
    lastLoadedSrl: number;
    refreshJobs: () => Promise<Job[]>;
    isWatching: boolean;
    remainingSeconds: number;
    pollCount: number;
    startWatch: () => void;
    stopWatch: () => void;
}

/**
 * 작업 현황을 불러오고, 자동 업데이트를 켜면 정해진 시간 동안 반복해서 불러온다.
 * 진행 중이던 작업이 모두 끝나거나 요청이 실패하면 일찍 멈춘다.
 */
export default function useJobWatch<Job extends { srl: number; status: JobStatus }>({
    fetchJobs,
    onFinish,
    onPollError,
}: JobWatchOptions<Job>): JobWatch<Job> {
    const [jobs, setJobs] = useState<Job[] | null>(null);
    const [lastLoadedSrl, setLastLoadedSrl] = useState(0);
    const [remainingSeconds, setRemainingSeconds] = useState(0);
    const [pollCount, setPollCount] = useState(0);
    const jobsRef = useRef<Job[] | null>(null);
    const latestRequestIdRef = useRef(0);
    const isWatching = remainingSeconds > 0;

    // 자동 업데이트와 직접 요청이 겹칠 때, 먼저 보낸 요청의 늦은 응답이 최신 현황을 덮어쓰지 않게 한다
    const refreshJobs = useCallback(async () => {
        const requestId = ++latestRequestIdRef.current;
        const latestJobs = await fetchJobs();
        if (latestRequestIdRef.current !== requestId) return jobsRef.current ?? latestJobs;
        if (jobsRef.current === null) setLastLoadedSrl(Math.max(0, ...latestJobs.map(({ srl }) => srl)));
        jobsRef.current = latestJobs;
        setJobs(latestJobs);
        return latestJobs;
    }, [fetchJobs]);

    const pollJobs = useEffectEvent(async () => {
        const activeSrls = new Set(jobsRef.current?.filter(isActiveJob).map(({ srl }) => srl));
        try {
            const latestJobs = await refreshJobs();
            latestJobs.filter((job) => activeSrls.has(job.srl) && !isActiveJob(job)).forEach(onFinish);
            return latestJobs;
        } catch (error) {
            onPollError(error);
            return null;
        }
    });

    useEffect(() => {
        if (!isWatching) return;

        let isCurrent = true;
        let isPolling = false;
        let hasSeenActiveJob = false;

        const poll = async () => {
            if (isPolling) return;
            isPolling = true;
            const latestJobs = await pollJobs();
            isPolling = false;
            if (!isCurrent) return;
            if (!latestJobs) {
                setRemainingSeconds(0);
                return;
            }
            setPollCount((count) => count + 1);
            const hasActiveJob = latestJobs.some(isActiveJob);
            if (hasSeenActiveJob && !hasActiveJob) setRemainingSeconds(0);
            hasSeenActiveJob ||= hasActiveJob;
        };

        void poll();
        const pollInterval = window.setInterval(() => void poll(), POLL_INTERVAL_MS);
        const countdownInterval = window.setInterval(
            () => setRemainingSeconds((seconds) => Math.max(0, seconds - 1)),
            1000,
        );
        return () => {
            isCurrent = false;
            window.clearInterval(pollInterval);
            window.clearInterval(countdownInterval);
        };
    }, [isWatching]);

    const startWatch = useCallback(() => setRemainingSeconds(WATCH_DURATION_SECONDS), []);
    const stopWatch = useCallback(() => setRemainingSeconds(0), []);

    return { jobs, lastLoadedSrl, refreshJobs, isWatching, remainingSeconds, pollCount, startWatch, stopWatch };
}
