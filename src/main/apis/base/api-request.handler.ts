import type { AxiosError } from 'axios';
import { toast } from '../../components/toast';

export function handleError(error: AxiosError) {
    if (!error.response) {
        return Promise.reject(error);
    }

    if (error.response.status === 401) {
        const record = {
            status: error.response?.status,
            method: error.config?.method,
            path: error.config?.url,
            content: error.response?.statusText || error.response?.data || error.cause,
        };
        toast.error('해당 페이지 사용 권한이 없습니다', record);
    }
    if (error.response.status === 403) {
        if (window.location.pathname !== '/auth/signin') {
            window.location.href = '/auth/signin';
        }
    }
    return Promise.reject(error);
}
