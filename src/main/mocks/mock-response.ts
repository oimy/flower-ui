import type { ApplicationFetch } from '@apis/app/application.model';
import { HttpResponse } from 'msw/http';
import { mockStore } from './mock-store';

export const FLOWER_API_URL = '/api/flower/v1';
export const EDGE_API_URL = '/edge';

export function respondOk() {
    return new HttpResponse(null, { status: 200 });
}

// resolver 안에서 던진 Response는 msw가 그대로 응답으로 사용한다
function createNotFoundResponse(message: string) {
    return HttpResponse.json({ message }, { status: 404 });
}

export function findBySrl<Entity extends { srl: number }>(entities: Entity[], srl: unknown): Entity {
    const entity = entities.find((candidate) => candidate.srl === Number(srl));
    if (!entity) throw createNotFoundResponse(`srl ${String(srl)}을(를) 찾을 수 없습니다.`);
    return entity;
}

export function removeBySrl<Entity extends { srl: number }>(entities: Entity[], srl: unknown): void {
    entities.splice(entities.indexOf(findBySrl(entities, srl)), 1);
}

export function findApplication(srl: unknown): ApplicationFetch {
    return findBySrl(mockStore.applications, srl);
}

export function findDeployment(applicationSrl: unknown) {
    const { deployment } = findApplication(applicationSrl);
    if (!deployment) throw createNotFoundResponse('배포 정보가 없습니다.');
    return deployment;
}

export function findProject(applicationSrl: unknown) {
    const { project } = findApplication(applicationSrl);
    if (!project) throw createNotFoundResponse('연결된 프로젝트가 없습니다.');
    return project;
}
