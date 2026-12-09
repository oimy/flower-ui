export interface ApplicationCreate {
    name: string;
    namespace: string;
    comment: string;
    version: string;
    replicaCount: number;
    entrypoints: string[];
    args: string[];
    internalPort: number;
    externalPort: number;
    projectName: string;
    projectOwner: string;
    projectBranch: string;
    dockerfilePath: string;
}

export interface Deployment {
    srl: number;
    replicaCount: number;
}

export interface Project {
    srl: number;
    name: string;
    owner: string;
    branch: string;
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

export type LabelLocationType = 'DEPLOYMENT' | 'SELECTOR' | 'TEMPLATE' | 'SERVICE';

export interface Label {
    srl: number;
    locationType: LabelLocationType;
    field: string;
    value: string;
}

export interface DeploymentFetch {
    srl: number;
    replicaCount: number;
    containers: Container[];
}

export interface Container {
    srl: number;
    deploymentSrl: number;
    name: string;
    image: string;
    entrypoints: string[];
    args: string[];
    resourceMap: Record<string, unknown>;
    probeMap: Record<string, unknown>;
    etcMap: Record<string, unknown>;
}

export interface VolumeMount {
    containerSrl: number;
    volumeSrl: number;
    path: string;
}

export interface Volume {
    srl: number;
    name: string;
    sourceType: VolumeSourceType;
    source: string;
    mounts: VolumeMount[];
}

export type ServiceType = 'CLUSTER_IP' | 'NODE_PORT' | 'LOAD_BALANCER';
export type ProtocolType = 'TCP';

export interface Service {
    srl: number;
    name: string;
    serviceType: ServiceType;
    protocolType: ProtocolType;
    port: number;
    targetPort: number;
    nodePort: number | null;
}

export interface Environment {
    srl: number;
    name: string;
    label: string;
    value: string;
}

export interface SecretStorage {
    name: string;
    sourcePath: string;
    mountPath: string;
}

export type VolumeSourceType = 'CONFIGMAP' | 'SECRET';

export interface VolumeSave {
    name: string;
    sourceType: VolumeSourceType;
    source: string;
}

export interface ServiceSave {
    name: string;
    serviceType: ServiceType;
    protocolType: ProtocolType;
    port: number;
    targetPort: number;
    nodePort: number | null;
}

export type ServiceModify = Omit<ServiceSave, 'name'>;

export interface LabelSave {
    locationType: LabelLocationType;
    field: string;
    value: string;
}

export interface EnvironmentSave {
    name: string;
    label: string;
    value: string;
}

export interface ContainerSave {
    name: string;
    image: string;
    entrypoints: string[];
    args: string[];
    resourceMap: Record<string, unknown>;
    probeMap: Record<string, unknown>;
    etcMap: Record<string, unknown>;
}

export type ContainerModify = Omit<ContainerSave, 'name'>;

export interface DeploymentModify {
    replicaCount: number;
}

export interface ProjectModify {
    name: string;
    branch: string;
    dockerfilePath: string;
}

export interface VolumeMountSave {
    containerSrl: number;
    volumeSrl: number;
    path: string;
}
