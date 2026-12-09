import { createApiRequestBuilder } from './api-request.builder.ts';

export const FlowerApiRequestBuilder = () => createApiRequestBuilder({ baseUrl: '/api/flower/v1' });

export const EdgeApiRequestBuilder = () => createApiRequestBuilder({ baseUrl: '/edge' });
