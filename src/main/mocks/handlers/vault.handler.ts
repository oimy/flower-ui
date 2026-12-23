import type { AppRoleGenerateSecretIdResponse, AppRoleReadRoleIdResponse } from '@apis/vault/approle.model';
import type { UserpassList, UserpassLogin } from '@apis/vault/userpass.model';
import { http, HttpResponse } from 'msw/http';
import { FLOWER_API_URL, respondOk } from '../mock-response';
import { issueSrl, mockStore } from '../mock-store';

const VAULT_URL = `${FLOWER_API_URL}/vault`;
const VAULT_TOKEN_PREFIX = 'mock-vault-token.';
const WRAPPED_SECRET_ID_TTL_SECONDS = 300;

// 토큰에 사용자 이름을 담아 두어, 새로고침으로 mockStore가 초기화돼도 로그인한 사용자를 알 수 있다
function createVaultToken(username: string): string {
    return `${VAULT_TOKEN_PREFIX}${encodeURIComponent(username)}`;
}

function requireVaultUsername(request: Request): string {
    const token = request.headers.get('X-Vault-Token');
    if (!token?.startsWith(VAULT_TOKEN_PREFIX)) {
        throw HttpResponse.json({ message: 'Vault 로그인이 필요합니다.' }, { status: 401 });
    }
    return decodeURIComponent(token.slice(VAULT_TOKEN_PREFIX.length));
}

export const vaultHandlers = [
    http.post<never, UserpassLogin>(`${VAULT_URL}/auth/userpass/login`, async ({ request }) => {
        const { username } = await request.json();
        return HttpResponse.text(createVaultToken(username));
    }),
    http.get(`${VAULT_URL}/auth/userpass/list`, ({ request }) => {
        const username = requireVaultUsername(request);
        const userpassList: UserpassList = {
            data: { keys: [...new Set([...mockStore.vaultUsernames, username])] },
        };
        return HttpResponse.json(userpassList);
    }),
    http.post<{ approleName: string }>(`${VAULT_URL}/auth/approle/:approleName/role-id`, ({ params, request }) => {
        requireVaultUsername(request);
        const roleIdResponse: AppRoleReadRoleIdResponse = {
            data: { roleId: `mock-role-id-${params.approleName}` },
            leaseDuration: 0,
            renewable: false,
        };
        return HttpResponse.json(roleIdResponse);
    }),
    http.post<{ approleName: string }>(`${VAULT_URL}/auth/approle/:approleName/secret-id`, ({ params, request }) => {
        requireVaultUsername(request);
        const secretIdResponse: AppRoleGenerateSecretIdResponse = {
            renewable: false,
            wrapInfo: {
                token: `mock-wrapped-secret-id-${issueSrl()}`,
                ttl: WRAPPED_SECRET_ID_TTL_SECONDS,
                creationTime: new Date().toISOString(),
                creationPath: `auth/approle/role/${params.approleName}/secret-id`,
            },
        };
        return HttpResponse.json(secretIdResponse);
    }),
    http.get(`${VAULT_URL}/application/list`, ({ request }) => {
        requireVaultUsername(request);
        return HttpResponse.json(mockStore.vaultApplicationNames);
    }),
    http.post<{ name: string }>(`${VAULT_URL}/application/:name`, ({ params, request }) => {
        requireVaultUsername(request);
        if (!mockStore.vaultApplicationNames.includes(params.name)) mockStore.vaultApplicationNames.push(params.name);
        return respondOk();
    }),
    http.delete<{ name: string }>(`${VAULT_URL}/application/:name`, ({ params, request }) => {
        requireVaultUsername(request);
        mockStore.vaultApplicationNames = mockStore.vaultApplicationNames.filter((name) => name !== params.name);
        return respondOk();
    }),
];
