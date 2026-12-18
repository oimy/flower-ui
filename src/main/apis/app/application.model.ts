import {
    Deployment,
    DeploymentFetch,
    Environment,
    Label,
    Project,
    SecretStorage,
    Service,
    Volume,
} from './resource.model';

export interface ApplicationCreate {
    name: string;
    namespace: string;
    comment: string;
    version: string;
    replicas: number;
    entrypoints: string[];
    args: string[];
    internalPort: number;
    externalPort: number;
    projectName: string;
    projectOwner: string;
    projectBranch: string;
    dockerfilePath: string;
}

export interface Application {
    srl: number;
    name: string;
    namespace: string;
    comment: string;
    version: string;
    deployment: Deployment | null;
    project: Project | null;
}

export interface ApplicationFetch {
    srl: number;
    name: string;
    namespace: string;
    comment: string;
    version: string;
    labels: Label[];
    deployment: DeploymentFetch | null;
    volumes: Volume[];
    services: Service[];
    environments: Environment[];
    secretStorages: SecretStorage[];
    project: Project | null;
}
