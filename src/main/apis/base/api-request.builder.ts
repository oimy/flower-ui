import axios, { type AxiosInstance } from 'axios';
import { handleError, handleSuccess } from './api-request.handler.ts';
import type { ApiRequest, ApiRequestArgumentType, ApiRequestMethod } from './api-request.model.ts';

export class ApiRequestBuilder<P extends Record<string, unknown>, Q, B, R> {
    private readonly api: AxiosInstance;
    private readonly method: ApiRequestMethod;
    private readonly headers: Record<string, string>;
    private readonly path: (kwargs: P) => string;
    private readonly convertResponse: (content: never) => R;
    private readonly audit: boolean;

    constructor(
        api: AxiosInstance,
        method: ApiRequestMethod,
        headers: Record<string, string>,
        path: (kwargs: P) => string,
        convertResponse: (content: never) => R,
        audit: boolean,
    ) {
        this.api = api;
        this.method = method;
        this.headers = headers;
        this.path = path;
        this.convertResponse = convertResponse;
        this.audit = audit;
    }

    setMethod(method: ApiRequestMethod) {
        return new ApiRequestBuilder<P, Q, B, R>(
            this.api,
            method,
            this.headers,
            this.path,
            this.convertResponse,
            this.audit,
        );
    }

    setPath<P extends Record<string, unknown>>(path: (kwargs: P) => string) {
        return new ApiRequestBuilder<P, Q, B, R>(
            this.api,
            this.method,
            this.headers,
            path,
            this.convertResponse,
            this.audit,
        );
    }

    setQuery<Q>() {
        return new ApiRequestBuilder<P, Q, B, R>(
            this.api,
            this.method,
            this.headers,
            this.path,
            this.convertResponse,
            this.audit,
        );
    }

    setBody<B>() {
        return new ApiRequestBuilder<P, Q, B, R>(
            this.api,
            this.method,
            this.headers,
            this.path,
            this.convertResponse,
            this.audit,
        );
    }

    setResponse<R>() {
        const genericMatchResponse = (content: never) => this.convertResponse(content) as unknown as R;
        return new ApiRequestBuilder<P, Q, B, R>(
            this.api,
            this.method,
            this.headers,
            this.path,
            genericMatchResponse,
            this.audit,
        );
    }

    setResponseConvert<R>(convertResponse: (content: never) => R) {
        return new ApiRequestBuilder<P, Q, B, R>(
            this.api,
            this.method,
            this.headers,
            this.path,
            convertResponse,
            this.audit,
        );
    }

    setAudit() {
        return new ApiRequestBuilder<P, Q, B, R>(
            this.api,
            this.method,
            this.headers,
            this.path,
            this.convertResponse,
            true,
        );
    }

    build(): ApiRequest<P, Q, B, R> {
        return {
            request: (requestArgument: ApiRequestArgumentType<P, Q, B>) => {
                const completedPath = requestArgument.path ? this.path(requestArgument.path) : this.path({} as P);
                return this.api.request({
                    url: completedPath ? completedPath : '',
                    method: this.method,
                    headers: { ...this.headers, ...getAuditHeaders(this.audit), ...requestArgument.headers },
                    params: requestArgument.query || {},
                    data: requestArgument.body || {},
                    paramsSerializer: {
                        indexes: null,
                    },
                    withCredentials: true,
                });
            },
            convertResponse: this.convertResponse,
        };
    }
}

const getAuditHeaders = (audit: boolean): Record<string, string> => {
    if (!audit) return {};
    return { 'X-Audited-By': 'true' };
};

export const createApiRequestBuilder = ({
    baseUrl,
    method = 'GET',
    header = {},
}: {
    baseUrl: string;
    method?: ApiRequestMethod;
    header?: Record<string, string>;
}) => {
    const api: AxiosInstance = axios.create({ baseURL: baseUrl });
    api.interceptors.response.use(handleSuccess, handleError);

    return new ApiRequestBuilder<Record<string, unknown>, undefined, undefined, unknown>(
        api,
        method,
        header,
        () => '',
        (content) => content,
        false,
    );
};
