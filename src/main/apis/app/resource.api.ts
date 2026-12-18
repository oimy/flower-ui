import { FlowerApiRequestBuilder } from '@apis/base/api-request.instance';
import type {
    Container,
    ContainerModify,
    ContainerSave,
    Deployment,
    DeploymentModify,
    Environment,
    EnvironmentSave,
    Label,
    LabelSave,
    Project,
    ProjectModify,
    SecretStorage,
    SecretStorageSave,
    Service,
    ServiceModify,
    ServiceSave,
    Volume,
    VolumeMount,
    VolumeMountSave,
    VolumeSave,
} from './resource.model';

export const getApplicationVolumes = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath<{ applicationSrl: number }>(({ applicationSrl }) => `/applications/${applicationSrl}/volumes`)
    .setResponse<Volume[]>()
    .build();

export const saveApplicationVolume = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath<{ applicationSrl: number }>(({ applicationSrl }) => `/applications/${applicationSrl}/volumes`)
    .setBody<VolumeSave>()
    .setAudit()
    .build();

export const deleteApplicationVolume = FlowerApiRequestBuilder()
    .setMethod('DELETE')
    .setPath<{ applicationSrl: number; volumeSrl: number }>(
        ({ applicationSrl, volumeSrl }) => `/applications/${applicationSrl}/volumes/${volumeSrl}`,
    )
    .setAudit()
    .build();

export const getApplicationServices = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath<{ applicationSrl: number }>(({ applicationSrl }) => `/applications/${applicationSrl}/services`)
    .setResponse<Service[]>()
    .build();

export const saveApplicationService = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath<{ applicationSrl: number }>(({ applicationSrl }) => `/applications/${applicationSrl}/services`)
    .setBody<ServiceSave>()
    .setAudit()
    .build();

export const modifyApplicationService = FlowerApiRequestBuilder()
    .setMethod('PATCH')
    .setPath<{ applicationSrl: number; serviceSrl: number }>(
        ({ applicationSrl, serviceSrl }) => `/applications/${applicationSrl}/services/${serviceSrl}`,
    )
    .setBody<ServiceModify>()
    .setAudit()
    .build();

export const deleteApplicationService = FlowerApiRequestBuilder()
    .setMethod('DELETE')
    .setPath<{ applicationSrl: number; serviceSrl: number }>(
        ({ applicationSrl, serviceSrl }) => `/applications/${applicationSrl}/services/${serviceSrl}`,
    )
    .setAudit()
    .build();

export const getApplicationLabels = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath<{ applicationSrl: number }>(({ applicationSrl }) => `/applications/${applicationSrl}/labels`)
    .setResponse<Label[]>()
    .build();

export const saveApplicationLabel = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath<{ applicationSrl: number }>(({ applicationSrl }) => `/applications/${applicationSrl}/labels`)
    .setBody<LabelSave>()
    .setAudit()
    .build();

export const deleteApplicationLabel = FlowerApiRequestBuilder()
    .setMethod('DELETE')
    .setPath<{ applicationSrl: number; labelSrl: number }>(
        ({ applicationSrl, labelSrl }) => `/applications/${applicationSrl}/labels/${labelSrl}`,
    )
    .setAudit()
    .build();

export const getApplicationEnvironments = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath<{ applicationSrl: number }>(({ applicationSrl }) => `/applications/${applicationSrl}/environments`)
    .setResponse<Environment[]>()
    .build();

export const saveApplicationEnvironment = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath<{ applicationSrl: number }>(({ applicationSrl }) => `/applications/${applicationSrl}/environments`)
    .setBody<EnvironmentSave>()
    .setAudit()
    .build();

export const deleteApplicationEnvironment = FlowerApiRequestBuilder()
    .setMethod('DELETE')
    .setPath<{ applicationSrl: number; environmentSrl: number }>(
        ({ applicationSrl, environmentSrl }) => `/applications/${applicationSrl}/environments/${environmentSrl}`,
    )
    .setAudit()
    .build();

export const getApplicationDeployment = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath<{ applicationSrl: number }>(({ applicationSrl }) => `/applications/${applicationSrl}/deployments`)
    .setResponse<Deployment>()
    .build();

export const modifyApplicationDeployment = FlowerApiRequestBuilder()
    .setMethod('PATCH')
    .setPath<{ applicationSrl: number }>(({ applicationSrl }) => `/applications/${applicationSrl}/deployments`)
    .setBody<DeploymentModify>()
    .setAudit()
    .build();

export const getApplicationProject = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath<{ applicationSrl: number }>(({ applicationSrl }) => `/applications/${applicationSrl}/projects`)
    .setResponse<Project>()
    .build();

export const modifyApplicationProject = FlowerApiRequestBuilder()
    .setMethod('PATCH')
    .setPath<{ applicationSrl: number; projectSrl: number }>(
        ({ applicationSrl, projectSrl }) => `/applications/${applicationSrl}/projects/${projectSrl}`,
    )
    .setBody<ProjectModify>()
    .setAudit()
    .build();

export const getApplicationContainers = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath<{ applicationSrl: number; deploymentSrl: number }>(
        ({ applicationSrl, deploymentSrl }) =>
            `/applications/${applicationSrl}/deployments/${deploymentSrl}/containers`,
    )
    .setResponse<Container[]>()
    .build();

export const saveApplicationContainer = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath<{ applicationSrl: number; deploymentSrl: number }>(
        ({ applicationSrl, deploymentSrl }) =>
            `/applications/${applicationSrl}/deployments/${deploymentSrl}/containers`,
    )
    .setBody<ContainerSave>()
    .setAudit()
    .build();

export const modifyApplicationContainer = FlowerApiRequestBuilder()
    .setMethod('PATCH')
    .setPath<{ applicationSrl: number; deploymentSrl: number; containerSrl: number }>(
        ({ applicationSrl, deploymentSrl, containerSrl }) =>
            `/applications/${applicationSrl}/deployments/${deploymentSrl}/containers/${containerSrl}`,
    )
    .setBody<ContainerModify>()
    .setAudit()
    .build();

export const deleteApplicationContainer = FlowerApiRequestBuilder()
    .setMethod('DELETE')
    .setPath<{ applicationSrl: number; deploymentSrl: number; containerSrl: number }>(
        ({ applicationSrl, deploymentSrl, containerSrl }) =>
            `/applications/${applicationSrl}/deployments/${deploymentSrl}/containers/${containerSrl}`,
    )
    .setAudit()
    .build();

export const getVolumeMounts = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath(() => '/applications/volume-mounts')
    .setQuery<{ volumeSrl: number }>()
    .setResponse<VolumeMount[]>()
    .build();

export const saveVolumeMount = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath(() => '/applications/volume-mounts')
    .setBody<VolumeMountSave>()
    .setAudit()
    .build();

export const deleteVolumeMount = FlowerApiRequestBuilder()
    .setMethod('DELETE')
    .setPath(() => '/applications/volume-mounts')
    .setQuery<{ volumeSrl: number; mountSrl: number }>()
    .setAudit()
    .build();

export const postSecretStorage = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath<{ applicationSrl: number }>(({ applicationSrl }) => `/applications/${applicationSrl}/secret-storages`)
    .setBody<SecretStorageSave>()
    .setAudit()
    .build();

export const getSecretStorages = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath<{ applicationSrl: number }>(({ applicationSrl }) => `/applications/${applicationSrl}/secret-storages`)
    .setResponse<SecretStorage>()
    .setAudit()
    .build();

export const deleteSecretStorage = FlowerApiRequestBuilder()
    .setMethod('DELETE')
    .setPath<{ applicationSrl: number; secretStorageSrl: number }>(
        ({ applicationSrl, secretStorageSrl }) => `/applications/${applicationSrl}/secret-storages/${secretStorageSrl}`,
    )
    .setAudit()
    .build();
