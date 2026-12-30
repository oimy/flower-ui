import type { Application, ApplicationCreate, ApplicationFetch } from '@apis/app/application.model';
import { http, HttpResponse } from 'msw/http';
import { findApplication, FLOWER_API_URL, removeBySrl, respondOk } from '../mock-response';
import { issueSrl, mockStore } from '../mock-store';

const APPLICATIONS_URL = `${FLOWER_API_URL}/applications`;

function toApplicationSummary(application: ApplicationFetch): Application {
    const { srl, name, namespace, comment, version, deployment, project } = application;
    return {
        srl,
        name,
        namespace,
        comment,
        version,
        deployment: deployment && {
            srl: deployment.srl,
            replicas: deployment.replicas,
            terminationGracePeriodSeconds: deployment.terminationGracePeriodSeconds,
            etcMap: deployment.etcMap,
        },
        project,
    };
}

function createApplication(application: ApplicationCreate): ApplicationFetch {
    const deploymentSrl = issueSrl();
    return {
        srl: issueSrl(),
        name: application.name,
        namespace: application.namespace,
        comment: application.comment,
        version: application.version,
        labels: [
            { srl: issueSrl(), locationType: 'SELECTOR', field: 'app', value: application.name },
            { srl: issueSrl(), locationType: 'TEMPLATE', field: 'app', value: application.name },
        ],
        deployment: {
            srl: deploymentSrl,
            replicas: application.replicas,
            terminationGracePeriodSeconds: 30,
            etcMap: {},
            containers: [
                {
                    srl: issueSrl(),
                    deploymentSrl,
                    name: application.name,
                    image: `registry.example.com/${application.namespace}/${application.name}`,
                    imagePullPolicy: 'IF_NOT_PRESENT',
                    initialized: false,
                    entrypoints: application.entrypoints,
                    args: application.args,
                    resourceMap: {},
                    probeMap: {},
                    etcMap: { ports: [{ containerPort: application.internalPort }] },
                },
            ],
        },
        volumes: [],
        services: [
            {
                srl: issueSrl(),
                name: application.name,
                serviceType: 'CLUSTER_IP',
                protocolType: 'TCP',
                port: application.externalPort,
                targetPort: application.internalPort,
                nodePort: null,
            },
        ],
        environments: [],
        secretStorages: [],
        project: {
            srl: issueSrl(),
            name: application.projectName,
            owner: application.projectOwner,
            branch: application.projectBranch,
            dockerfilePath: application.dockerfilePath,
        },
    };
}

export const applicationHandlers = [
    http.get(APPLICATIONS_URL, () => HttpResponse.json(mockStore.applications.map(toApplicationSummary))),
    http.post<never, ApplicationCreate>(APPLICATIONS_URL, async ({ request }) => {
        mockStore.applications.push(createApplication(await request.json()));
        return respondOk();
    }),
    http.get(`${APPLICATIONS_URL}/:applicationSrl`, ({ params }) =>
        HttpResponse.json(findApplication(params.applicationSrl)),
    ),
    http.delete(`${APPLICATIONS_URL}/:applicationSrl`, ({ params }) => {
        removeBySrl(mockStore.applications, params.applicationSrl);
        return respondOk();
    }),
];
