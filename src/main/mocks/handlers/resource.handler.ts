import type {
    ContainerModify,
    ContainerSave,
    DeploymentModify,
    EnvironmentSave,
    LabelSave,
    ProjectModify,
    SecretStorageSave,
    ServiceModify,
    ServiceSave,
    VolumeMountSave,
    VolumeSave,
} from '@apis/app/resource.model';
import { http, HttpResponse } from 'msw/http';
import {
    findApplication,
    findBySrl,
    findDeployment,
    findProject,
    FLOWER_API_URL,
    removeBySrl,
    respondOk,
} from '../mock-response';
import { issueSrl, mockStore } from '../mock-store';

const APPLICATION_URL = `${FLOWER_API_URL}/applications/:applicationSrl`;
const CONTAINERS_URL = `${APPLICATION_URL}/deployments/:deploymentSrl/containers`;
const VOLUME_MOUNTS_URL = `${FLOWER_API_URL}/applications/volume-mounts`;

type ApplicationParams = { applicationSrl: string };

function findVolume(volumeSrl: unknown) {
    return findBySrl(
        mockStore.applications.flatMap(({ volumes }) => volumes),
        volumeSrl,
    );
}

const volumeMountHandlers = [
    http.get(VOLUME_MOUNTS_URL, ({ request }) => {
        const { searchParams } = new URL(request.url);
        return HttpResponse.json(findVolume(searchParams.get('volumeSrl')).mounts);
    }),
    http.post<never, VolumeMountSave>(VOLUME_MOUNTS_URL, async ({ request }) => {
        const volumeMount = await request.json();
        findVolume(volumeMount.volumeSrl).mounts.push({
            ...volumeMount,
            srl: issueSrl(),
            subPath: volumeMount.subPath ?? '',
        });
        return respondOk();
    }),
    http.delete(VOLUME_MOUNTS_URL, ({ request }) => {
        const { searchParams } = new URL(request.url);
        removeBySrl(findVolume(searchParams.get('volumeSrl')).mounts, searchParams.get('mountSrl'));
        return respondOk();
    }),
];

const volumeHandlers = [
    http.get(`${APPLICATION_URL}/volumes`, ({ params }) =>
        HttpResponse.json(findApplication(params.applicationSrl).volumes),
    ),
    http.post<ApplicationParams, VolumeSave>(`${APPLICATION_URL}/volumes`, async ({ params, request }) => {
        const volume = await request.json();
        findApplication(params.applicationSrl).volumes.push({ ...volume, srl: issueSrl(), mounts: [] });
        return respondOk();
    }),
    http.delete(`${APPLICATION_URL}/volumes/:volumeSrl`, ({ params }) => {
        removeBySrl(findApplication(params.applicationSrl).volumes, params.volumeSrl);
        return respondOk();
    }),
];

const serviceHandlers = [
    http.get(`${APPLICATION_URL}/services`, ({ params }) =>
        HttpResponse.json(findApplication(params.applicationSrl).services),
    ),
    http.post<ApplicationParams, ServiceSave>(`${APPLICATION_URL}/services`, async ({ params, request }) => {
        const service = await request.json();
        findApplication(params.applicationSrl).services.push({ ...service, srl: issueSrl() });
        return respondOk();
    }),
    http.patch<ApplicationParams & { serviceSrl: string }, ServiceModify>(
        `${APPLICATION_URL}/services/:serviceSrl`,
        async ({ params, request }) => {
            const service = findBySrl(findApplication(params.applicationSrl).services, params.serviceSrl);
            Object.assign(service, await request.json());
            return respondOk();
        },
    ),
    http.delete(`${APPLICATION_URL}/services/:serviceSrl`, ({ params }) => {
        removeBySrl(findApplication(params.applicationSrl).services, params.serviceSrl);
        return respondOk();
    }),
];

const labelHandlers = [
    http.get(`${APPLICATION_URL}/labels`, ({ params }) =>
        HttpResponse.json(findApplication(params.applicationSrl).labels),
    ),
    http.post<ApplicationParams, LabelSave>(`${APPLICATION_URL}/labels`, async ({ params, request }) => {
        const label = await request.json();
        findApplication(params.applicationSrl).labels.push({ ...label, srl: issueSrl() });
        return respondOk();
    }),
    http.delete(`${APPLICATION_URL}/labels/:labelSrl`, ({ params }) => {
        removeBySrl(findApplication(params.applicationSrl).labels, params.labelSrl);
        return respondOk();
    }),
];

const environmentHandlers = [
    http.get(`${APPLICATION_URL}/environments`, ({ params }) =>
        HttpResponse.json(findApplication(params.applicationSrl).environments),
    ),
    http.post<ApplicationParams, EnvironmentSave>(`${APPLICATION_URL}/environments`, async ({ params, request }) => {
        const environment = await request.json();
        findApplication(params.applicationSrl).environments.push({ ...environment, srl: issueSrl() });
        return respondOk();
    }),
    http.delete(`${APPLICATION_URL}/environments/:environmentSrl`, ({ params }) => {
        removeBySrl(findApplication(params.applicationSrl).environments, params.environmentSrl);
        return respondOk();
    }),
];

const deploymentHandlers = [
    http.get(`${APPLICATION_URL}/deployments`, ({ params }) => {
        const { srl, replicas, terminationGracePeriodSeconds, etcMap } = findDeployment(params.applicationSrl);
        return HttpResponse.json({ srl, replicas, terminationGracePeriodSeconds, etcMap });
    }),
    http.patch<ApplicationParams, DeploymentModify>(`${APPLICATION_URL}/deployments`, async ({ params, request }) => {
        Object.assign(findDeployment(params.applicationSrl), await request.json());
        return respondOk();
    }),
];

const projectHandlers = [
    http.get(`${APPLICATION_URL}/projects`, ({ params }) => HttpResponse.json(findProject(params.applicationSrl))),
    http.patch<ApplicationParams & { projectSrl: string }, ProjectModify>(
        `${APPLICATION_URL}/projects/:projectSrl`,
        async ({ params, request }) => {
            Object.assign(findProject(params.applicationSrl), await request.json());
            return respondOk();
        },
    ),
];

const containerHandlers = [
    http.get(CONTAINERS_URL, ({ params }) => HttpResponse.json(findDeployment(params.applicationSrl).containers)),
    http.post<ApplicationParams & { deploymentSrl: string }, ContainerSave>(
        CONTAINERS_URL,
        async ({ params, request }) => {
            const deployment = findDeployment(params.applicationSrl);
            const container = await request.json();
            deployment.containers.push({ ...container, srl: issueSrl(), deploymentSrl: deployment.srl });
            return respondOk();
        },
    ),
    http.patch<ApplicationParams & { deploymentSrl: string; containerSrl: string }, ContainerModify>(
        `${CONTAINERS_URL}/:containerSrl`,
        async ({ params, request }) => {
            const container = findBySrl(findDeployment(params.applicationSrl).containers, params.containerSrl);
            Object.assign(container, await request.json());
            return respondOk();
        },
    ),
    http.delete(`${CONTAINERS_URL}/:containerSrl`, ({ params }) => {
        removeBySrl(findDeployment(params.applicationSrl).containers, params.containerSrl);
        for (const volume of findApplication(params.applicationSrl).volumes) {
            volume.mounts = volume.mounts.filter(({ containerSrl }) => containerSrl !== Number(params.containerSrl));
        }
        return respondOk();
    }),
];

const secretStorageHandlers = [
    http.get(`${APPLICATION_URL}/secret-storages`, ({ params }) =>
        HttpResponse.json(findApplication(params.applicationSrl).secretStorages),
    ),
    http.post<ApplicationParams, SecretStorageSave>(
        `${APPLICATION_URL}/secret-storages`,
        async ({ params, request }) => {
            const secretStorage = await request.json();
            findApplication(params.applicationSrl).secretStorages.push({ ...secretStorage, srl: issueSrl() });
            return respondOk();
        },
    ),
    http.delete(`${APPLICATION_URL}/secret-storages/:secretStorageSrl`, ({ params }) => {
        removeBySrl(findApplication(params.applicationSrl).secretStorages, params.secretStorageSrl);
        return respondOk();
    }),
];

export const resourceHandlers = [
    ...volumeMountHandlers,
    ...volumeHandlers,
    ...serviceHandlers,
    ...labelHandlers,
    ...environmentHandlers,
    ...deploymentHandlers,
    ...projectHandlers,
    ...containerHandlers,
    ...secretStorageHandlers,
];
