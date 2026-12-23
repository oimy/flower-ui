import { http, HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { network } from 'virtual:msw';
import { applicationHandlers } from './handlers/application.handler';
import { jobHandlers } from './handlers/job.handler';
import { resourceHandlers } from './handlers/resource.handler';
import { signHandlers } from './handlers/sign.handler';
import { vaultHandlers } from './handlers/vault.handler';
import { EDGE_API_URL, FLOWER_API_URL } from './mock-response';

const RESPONSE_DELAY_MS = 300;
const API_URL_PATTERNS = [`${FLOWER_API_URL}/*`, `${EDGE_API_URL}/*`];

// 아무것도 반환하지 않으면 다음 핸들러로 넘어간다. 로딩 화면을 볼 수 있도록 응답만 늦춘다
const delayHandlers = API_URL_PATTERNS.map((urlPattern) =>
    http.all(urlPattern, async () => {
        await delay(RESPONSE_DELAY_MS);
    }),
);

const missingMockHandlers = API_URL_PATTERNS.map((urlPattern) =>
    http.all(urlPattern, ({ request }) => {
        const message = `mock이 없는 API입니다: ${request.method} ${new URL(request.url).pathname}`;
        console.error(message);
        return HttpResponse.json({ message }, { status: 501 });
    }),
);

export async function startMockApi(): Promise<void> {
    network.configure({
        handlers: [
            ...delayHandlers,
            ...signHandlers,
            // `/applications/volume-mounts`가 `/applications/:applicationSrl`보다 먼저 일치해야 한다
            ...resourceHandlers,
            ...applicationHandlers,
            ...jobHandlers,
            ...vaultHandlers,
            ...missingMockHandlers,
        ],
        onUnhandledFrame: 'bypass',
    });
    await network.enable();
}
