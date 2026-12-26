import type { BuildJob } from '@apis/app/build.model';
import { postDeployJob } from '@apis/app/deploy.api';
import { postAppRoleId, postAppSecretId } from '@apis/vault/approle.api';
import { getTokenHeader } from '@apis/vault/vault.util';
import { isAxiosError } from 'axios';
import useRequest from './use-request';
import useVaultAuth from './use-vault-auth';

interface DeployCreation {
    buildJob: BuildJob;
    applicationName: string;
    vaultToken: string;
}

/**
 * AppRole 인증 정보를 발급받아 배포 작업을 만든다. 실패하면 오류를 그대로 던진다.
 * Vault 토큰이 거부되면(401) 토큰을 지우고 로그인 창을 연다.
 */
export default function useDeployCreation() {
    const { fetch: fetchRoleId, loading: isFetchingRoleId } = useRequest(postAppRoleId);
    const { fetch: fetchSecretId, loading: isFetchingSecretId } = useRequest(postAppSecretId);
    const { fetch: requestDeployJob, loading: isCreating } = useRequest(postDeployJob);
    const { requireAuth: requireVaultAuth, clearAuth: clearVaultToken } = useVaultAuth();

    const createDeployJob = async ({ buildJob, applicationName, vaultToken }: DeployCreation) => {
        const approleName = `${applicationName}-app`;
        try {
            const headers = getTokenHeader(vaultToken);
            const [roleIdResponse, secretIdResponse] = await Promise.all([
                fetchRoleId({ path: { approleName }, headers }),
                fetchSecretId({ path: { approleName }, headers }),
            ]);
            const roleId = roleIdResponse.data?.roleId;
            const secretId = secretIdResponse.wrapInfo?.token;
            if (typeof roleId !== 'string' || typeof secretId !== 'string') {
                throw new Error('AppRole 인증 정보 응답 형식이 올바르지 않습니다.');
            }
            if (!roleId || !secretId) throw new Error('AppRole 인증 정보를 모두 받아오지 못했습니다.');

            await requestDeployJob({
                body: { buildJobSrl: buildJob.srl, applicationSrl: buildJob.applicationSrl, roleId, secretId },
            });
        } catch (error) {
            if (isAxiosError(error) && error.response?.status === 401) {
                clearVaultToken();
                requireVaultAuth();
            }
            throw error;
        }
    };

    return { createDeployJob, isAuthenticating: isFetchingRoleId || isFetchingSecretId, isCreating };
}
