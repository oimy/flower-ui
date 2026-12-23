import type { Session, Sign } from '@apis/auth/signin.model';
import { http, HttpResponse } from 'msw/http';
import { EDGE_API_URL, respondOk } from '../mock-response';

const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

export const signHandlers = [
    http.post<never, Sign>(`${EDGE_API_URL}/sign/user/in`, async ({ request }) => {
        const { username } = await request.json();
        const session: Session = {
            name: username,
            expiredAt: new Date(Date.now() + SESSION_DURATION_MS).toISOString(),
        };
        return HttpResponse.json(session);
    }),
    http.post(`${EDGE_API_URL}/sign/user/out`, () => respondOk()),
];
