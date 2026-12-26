import { getBuildJobs } from '@apis/app/build.api';
import { getDeployJobs } from '@apis/app/deploy.api';
import { useToast } from '@components/toast';
import { useAutoDeployStore } from '@hooks/use-auto-deploy-store';
import useDeployCreation from '@hooks/use-deploy-creation';
import useRequest from '@hooks/use-request';
import { useVaultTokenStore } from '@hooks/use-vault-token-store';
import { getErrorMessage } from '@utils/error-message';
import { isActiveJob } from '@utils/job';
import { useEffect, useEffectEvent, useRef } from 'react';

const CHECK_INTERVAL_MS = 5000;
// 자리를 비운 사이에 끝날 수 있으므로, 배포되지 않았다는 알림은 직접 닫을 때까지 남긴다
const PERSISTENT_TOAST = { duration: 0 };

/** 자동 배포를 예약한 빌드를 지켜보다가 성공하면 배포한다. 페이지를 옮겨도 계속되도록 앱 최상위에 한 번만 둔다. */
export default function AutoDeployWatcher() {
    const toast = useToast();
    const { fetch: fetchBuildJobs } = useRequest(getBuildJobs);
    const { fetch: fetchDeployJobs } = useRequest(getDeployJobs);
    const { createDeployJob } = useDeployCreation();
    const hasReservations = useAutoDeployStore(({ reservations }) => reservations.length > 0);
    const isCheckingRef = useRef(false);
    const hasCheckErrorRef = useRef(false);
    const loginRequestedSrlsRef = useRef(new Set<number>());

    const deployFinishedBuilds = async () => {
        // 조회 중에 추가된 예약은 응답에 없을 수 있으므로 조회 전 목록만 처리한다
        const { reservations, removeReservation } = useAutoDeployStore.getState();
        const buildJobs = await fetchBuildJobs({});
        const finishedReservations = reservations.filter(
            ({ buildJobSrl }) => !buildJobs.some((buildJob) => buildJob.srl === buildJobSrl && isActiveJob(buildJob)),
        );
        if (finishedReservations.length === 0) return;
        const deployJobs = await fetchDeployJobs({});

        for (const { buildJobSrl, applicationName } of finishedReservations) {
            const isReserved = useAutoDeployStore
                .getState()
                .reservations.some((reservation) => reservation.buildJobSrl === buildJobSrl);
            if (!isReserved) continue;

            const buildJob = buildJobs.find(({ srl }) => srl === buildJobSrl);
            if (buildJob?.status !== 'SUCCESS') {
                removeReservation(buildJobSrl);
                toast.warn(
                    `${applicationName} 빌드가 성공하지 못해 자동 배포를 취소했습니다.`,
                    undefined,
                    PERSISTENT_TOAST,
                );
                continue;
            }
            // 직접 배포했거나 배포 직후 새로고침한 경우 같은 빌드를 두 번 배포하지 않는다
            if (deployJobs.some((deployJob) => deployJob.buildJobSrl === buildJobSrl)) {
                removeReservation(buildJobSrl);
                continue;
            }

            const vaultUser = useVaultTokenStore.getState().getValidUser();
            if (!vaultUser) {
                // 닫은 로그인 창이 확인할 때마다 다시 열리지 않도록 빌드마다 한 번만 요청한다
                if (!loginRequestedSrlsRef.current.has(buildJobSrl)) {
                    loginRequestedSrlsRef.current.add(buildJobSrl);
                    useVaultTokenStore.getState().requireVaultAuth();
                    toast.warn(`${applicationName} 자동 배포를 이어가려면 Vault 로그인이 필요합니다.`);
                }
                continue;
            }

            try {
                await createDeployJob({ buildJob, applicationName, vaultToken: vaultUser.token });
            } catch (error) {
                // 토큰이 거부돼 지워졌으면 예약을 남겨 두고, 다시 로그인한 뒤 이어서 배포한다
                if (!useVaultTokenStore.getState().getValidUser()) {
                    loginRequestedSrlsRef.current.add(buildJobSrl);
                    continue;
                }
                removeReservation(buildJobSrl);
                toast.error(
                    `${applicationName} 자동 배포에 실패했습니다. 배포 페이지에서 직접 배포해 주세요.`,
                    { error: getErrorMessage(error) },
                    PERSISTENT_TOAST,
                );
                continue;
            }
            removeReservation(buildJobSrl);
            toast.success(`${applicationName} 빌드가 성공해 배포를 시작했습니다.`);
        }
    };

    const checkReservations = useEffectEvent(async () => {
        if (isCheckingRef.current) return;
        isCheckingRef.current = true;
        try {
            await deployFinishedBuilds();
            hasCheckErrorRef.current = false;
        } catch (error) {
            if (!hasCheckErrorRef.current) {
                toast.warn('자동 배포할 빌드를 확인하지 못했습니다. 계속 다시 시도합니다.', {
                    error: getErrorMessage(error),
                });
            }
            hasCheckErrorRef.current = true;
        } finally {
            isCheckingRef.current = false;
        }
    });

    useEffect(() => {
        if (!hasReservations) return;
        void checkReservations();
        const checkInterval = window.setInterval(() => void checkReservations(), CHECK_INTERVAL_MS);
        return () => window.clearInterval(checkInterval);
    }, [hasReservations]);

    return null;
}
