export interface Deployment {
    srl: number;
    replicas: number;
    terminationGracePeriodSeconds: number;
    etcMap: Record<string, unknown>;
}

export interface Project {
    srl: number;
    name: string;
    owner: string;
    branch: string;
    dockerfilePath: string;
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
    replicas: number;
    terminationGracePeriodSeconds: number;
    etcMap: Record<string, unknown>;
    containers: Container[];
}

export interface Container {
    srl: number;
    deploymentSrl: number;
    name: string;
    image: string;
    imagePullPolicy?: ImagePullPolicy;
    initialized: boolean;
    entrypoints: string[];
    args: string[];
    resourceMap: Record<string, unknown>;
    probeMap: Record<string, unknown>;
    etcMap: Record<string, unknown>;
}

export interface VolumeMount {
    srl: number;
    containerSrl: number;
    volumeSrl: number;
    path: string;
    subPath: string;
    readOnly: boolean;
}

export interface Volume {
    srl: number;
    name: string;
    sourceType: VolumeSourceType;
    sourceName: string;
    sourceKey: string;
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
    value: string;
}

export type SecretFormType = 'JSON' | 'YAML' | 'KEY_VALUE';

export interface SecretStorage {
    srl: number;
    name: string;
    path: string;
    fileName: string;
    formType: SecretFormType;
}

export interface SecretStorageSave {
    name: string;
    path: string;
    fileName: string;
    formType: SecretFormType;
}

export type VolumeSourceType = 'CONFIG_MAP' | 'SECRET' | 'EMPTY_DIR' | 'PERSISTENT_VOLUME_CLAIM';

export interface VolumeSave {
    name: string;
    sourceType: VolumeSourceType;
    sourceName: string;
    sourceKey: string;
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
    value: string;
}

export type ImagePullPolicy = 'NEVER' | 'ALWAYS' | 'IF_NOT_PRESENT';

export interface ContainerSave {
    name: string;
    image: string;
    imagePullPolicy: ImagePullPolicy;
    initialized: boolean;
    entrypoints: string[];
    args: string[];
    resourceMap: Record<string, unknown>;
    probeMap: Record<string, unknown>;
    etcMap: Record<string, unknown>;
}

export type ContainerModify = Omit<ContainerSave, 'name'>;

export interface DeploymentModify {
    replicas: number;
    terminationGracePeriodSeconds: number;
    etcMap: Record<string, unknown>;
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
    subPath: string | null;
    readOnly: boolean;
}
