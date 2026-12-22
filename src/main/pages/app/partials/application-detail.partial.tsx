import { ApplicationFetch } from '@apis/app/application.model';
import {
    deleteApplicationContainer,
    deleteApplicationEnvironment,
    deleteApplicationLabel,
    deleteApplicationService,
    deleteApplicationVolume,
    deleteSecretStorage,
    deleteVolumeMount,
    getSecretStorages,
    modifyApplicationContainer,
    modifyApplicationDeployment,
    modifyApplicationProject,
    modifyApplicationService,
    postSecretStorage,
    saveApplicationContainer,
    saveApplicationEnvironment,
    saveApplicationLabel,
    saveApplicationService,
    saveApplicationVolume,
    saveVolumeMount,
} from '@apis/app/resource.api';
import type {
    Container,
    ContainerModify,
    ContainerSave,
    DeploymentModify,
    EnvironmentSave,
    ImagePullPolicy,
    LabelLocationType,
    LabelSave,
    ProjectModify,
    SecretFormType,
    SecretStorage,
    SecretStorageSave,
    ServiceModify,
    ServiceSave,
    ServiceType,
    VolumeMountSave,
    VolumeSave,
    VolumeSourceType,
} from '@apis/app/resource.model';
import { useToast } from '@components/toast';
import useRequest from '@hooks/use-request';
import { ArrowLeft, Box, GitBranch, Layers3, Network, Pencil, Plus, Sprout, Trash2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import ApplicationResourceForm, {
    type ResourceFormInitial,
    type ResourceFormKind,
} from './application-resource-form.partial';

interface ApplicationDetailPartialProps {
    application: ApplicationFetch;
    onBack: () => void;
    onRefresh: () => Promise<void>;
}

type ResourceTab =
    | 'overview'
    | 'project'
    | 'deployment-containers'
    | 'services'
    | 'volumes-mounts'
    | 'environments-labels'
    | 'secret-storages';

interface ResourceTabOption {
    id: ResourceTab;
    label: string;
}

interface ResourceEditorState {
    kind: ResourceFormKind;
    initial?: ResourceFormInitial;
}

const RESOURCE_TABS: ResourceTabOption[] = [
    { id: 'overview', label: '개요' },
    { id: 'project', label: '프로젝트' },
    { id: 'deployment-containers', label: '배포 · 컨테이너' },
    { id: 'services', label: '서비스' },
    { id: 'volumes-mounts', label: '볼륨 · 마운트' },
    { id: 'environments-labels', label: '환경 변수 · 레이블' },
    { id: 'secret-storages', label: '시크릿 저장소' },
];

function getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

function getText(formData: FormData, key: string): string {
    return String(formData.get(key) ?? '').trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function getJsonRecord(formData: FormData, key: string): Record<string, unknown> {
    const jsonText = getText(formData, key);
    if (!jsonText) return {};

    let parsedValue: unknown;
    try {
        parsedValue = JSON.parse(jsonText);
    } catch {
        throw new Error('추가 설정에는 유효한 JSON 객체를 입력해주세요.');
    }

    if (!isRecord(parsedValue)) {
        throw new Error('추가 설정은 JSON 객체 형식이어야 합니다.');
    }
    return parsedValue;
}

function getNonNegativeInteger(formData: FormData, key: string): number {
    const value = getText(formData, key);
    const parsedNumber = Number(value);
    if (!value || !Number.isInteger(parsedNumber) || parsedNumber < 0) {
        throw new Error(`${key}에는 0 이상의 정수를 입력해주세요.`);
    }
    return parsedNumber;
}

function getRollingUpdateEnabled(formData: FormData): boolean {
    const value = getText(formData, 'rollingUpdateEnabled');
    if (value === 'enabled') return true;
    if (value === 'disabled') return false;
    throw new Error('RollingUpdate 전략 활성화 여부를 선택해주세요.');
}

function getSecretFormType(value: string): SecretFormType {
    if (value === 'JSON' || value === 'YAML' || value === 'KEY_VALUE') return value;
    throw new Error('올바른 시크릿 저장소 파일 형식을 선택해주세요.');
}

function normalizeSecretStorages(value: SecretStorage | SecretStorage[]): SecretStorage[] {
    return Array.isArray(value) ? value : [value];
}

function getNumber(formData: FormData, key: string): number {
    const parsedNumber = Number(formData.get(key));
    if (!Number.isInteger(parsedNumber) || parsedNumber < 1) {
        throw new Error(`${key}에는 1 이상의 정수를 입력해주세요.`);
    }
    return parsedNumber;
}

function getOptionalNumber(formData: FormData, key: string): number | null {
    const value = getText(formData, key);
    if (!value) return null;

    const parsedNumber = Number(value);
    if (!Number.isInteger(parsedNumber) || parsedNumber < 1) {
        throw new Error(`${key}에는 1 이상의 정수를 입력하거나 비워두세요.`);
    }
    return parsedNumber;
}

function getLines(formData: FormData, key: string): string[] {
    return getText(formData, key)
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
}

function asRecord(value: unknown): Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : {};
}

function updateRecord(original: unknown, fields: Record<string, unknown | undefined>): Record<string, unknown> {
    const updatedRecord = { ...asRecord(original) };
    for (const [key, value] of Object.entries(fields)) {
        if (value === undefined || value === '') {
            delete updatedRecord[key];
        } else {
            updatedRecord[key] = value;
        }
    }
    return updatedRecord;
}

function getOptionalInteger(formData: FormData, key: string, minimum: number, maximum?: number): number | undefined {
    const value = getText(formData, key);
    if (!value) return undefined;

    const parsedNumber = Number(value);
    if (
        !Number.isInteger(parsedNumber) ||
        parsedNumber < minimum ||
        (maximum !== undefined && parsedNumber > maximum)
    ) {
        throw new Error(`${key}에는 ${minimum} 이상의 정수를 입력해주세요.`);
    }
    return parsedNumber;
}

function updateNestedRecord(
    original: unknown,
    key: string,
    fields: Record<string, unknown | undefined>,
): Record<string, unknown> {
    const updatedRecord = { ...asRecord(original) };
    const updatedNestedRecord = updateRecord(updatedRecord[key], fields);
    if (Object.keys(updatedNestedRecord).length === 0) {
        delete updatedRecord[key];
    } else {
        updatedRecord[key] = updatedNestedRecord;
    }
    return updatedRecord;
}

function getContainerMaps(
    formData: FormData,
    container: Container | undefined,
): Pick<ContainerSave, 'imagePullPolicy' | 'resourceMap' | 'probeMap' | 'etcMap'> {
    let resourceMap = container?.resourceMap ?? {};
    for (const resourceLimit of ['requests', 'limits'] as const) {
        resourceMap = updateNestedRecord(resourceMap, resourceLimit, {
            cpu: getText(formData, `resource.${resourceLimit}.cpu`) || undefined,
            memory: getText(formData, `resource.${resourceLimit}.memory`) || undefined,
        });
    }

    let probeMap = container?.probeMap ?? {};
    for (const probeName of ['readinessProbe', 'livenessProbe', 'startupProbe'] as const) {
        const path = getText(formData, `probe.${probeName}.httpGet.path`);
        const port = getText(formData, `probe.${probeName}.httpGet.port`);
        if (Boolean(path) !== (port !== undefined)) {
            throw new Error(`${probeName} HTTP 프로브에는 경로와 포트를 모두 입력해주세요.`);
        }

        let updatedProbe = updateNestedRecord(probeMap, probeName, {
            initialDelaySeconds: getOptionalInteger(formData, `probe.${probeName}.initialDelaySeconds`, 0),
            periodSeconds: getOptionalInteger(formData, `probe.${probeName}.periodSeconds`, 1),
            timeoutSeconds: getOptionalInteger(formData, `probe.${probeName}.timeoutSeconds`, 1),
            failureThreshold: getOptionalInteger(formData, `probe.${probeName}.failureThreshold`, 0),
        });
        const existingProbe = asRecord(asRecord(probeMap)[probeName]);
        const updatedHttpGet = updateRecord(existingProbe.httpGet, {
            path: path || undefined,
            port,
        });
        const updatedProbeProperties = { ...asRecord(updatedProbe[probeName]) };
        if (Object.keys(updatedHttpGet).length === 0) {
            delete updatedProbeProperties.httpGet;
        } else {
            updatedProbeProperties.httpGet = updatedHttpGet;
        }
        updatedProbe = updateRecord(updatedProbe, {
            [probeName]: Object.keys(updatedProbeProperties).length > 0 ? updatedProbeProperties : undefined,
        });
        probeMap = updatedProbe;
    }

    let etcMap = updateRecord(container?.etcMap, { imagePullPolicy: undefined });
    const portNumbers = getLines(formData, 'etc.ports').map((value) => {
        const port = Number(value);
        if (!Number.isInteger(port) || port < 1 || port > 65535) {
            throw new Error('컨테이너 포트는 1~65535 사이의 정수로 입력해주세요.');
        }
        return port;
    });
    const existingPortsValue = asRecord(container?.etcMap).ports;
    const existingPorts: unknown[] = Array.isArray(existingPortsValue) ? existingPortsValue : [];
    const ports = portNumbers.map((containerPort, index) => updateRecord(existingPorts[index], { containerPort }));
    etcMap = updateRecord(etcMap, { ports: ports.length > 0 ? ports : undefined });

    return {
        imagePullPolicy: getImagePullPolicy(getText(formData, 'imagePullPolicy')),
        resourceMap,
        probeMap,
        etcMap,
    };
}

function getImagePullPolicy(value: string): ImagePullPolicy {
    if (value === 'NEVER' || value === 'ALWAYS' || value === 'IF_NOT_PRESENT') return value;
    throw new Error('올바른 이미지 풀 정책을 선택해주세요.');
}

function getServiceType(value: string): ServiceType {
    if (value === 'CLUSTER_IP' || value === 'NODE_PORT' || value === 'LOAD_BALANCER') return value;
    throw new Error('올바른 서비스 유형을 선택해주세요.');
}

function getVolumeSourceType(value: string): VolumeSourceType {
    if (value === 'CONFIG_MAP' || value === 'SECRET' || value === 'EMPTY_DIR' || value === 'PERSISTENT_VOLUME_CLAIM')
        return value;
    throw new Error('올바른 볼륨 소스 유형을 선택해주세요.');
}

function getLabelLocationType(value: string): LabelLocationType {
    if (value === 'DEPLOYMENT' || value === 'SELECTOR' || value === 'TEMPLATE' || value === 'SERVICE') {
        return value;
    }
    throw new Error('올바른 레이블 적용 위치를 선택해주세요.');
}

export default function ApplicationDetailPartial({ application, onBack, onRefresh }: ApplicationDetailPartialProps) {
    const toast = useToast();
    const { fetch: fetchSecretStorages, loading: isLoadingSecretStorages } = useRequest(getSecretStorages);
    const [activeTab, setActiveTab] = useState<ResourceTab>('overview');
    const [editor, setEditor] = useState<ResourceEditorState | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [secretStorageResult, setSecretStorageResult] = useState<{
        applicationSrl: number;
        secretStorages: SecretStorage[];
    } | null>(null);
    const [secretStorageError, setSecretStorageError] = useState('');

    const runMutation = async (operation: () => Promise<unknown>, successMessage: string) => {
        setIsSaving(true);
        try {
            await operation();
            setEditor(null);
            toast.success(successMessage);
            try {
                await onRefresh();
            } catch (error) {
                toast.error('변경 사항은 저장됐지만 최신 정보를 다시 불러오지 못했습니다.', {
                    applicationSrl: application.srl,
                    error: getErrorMessage(error),
                });
            }
        } catch (error) {
            toast.error('자원을 저장하지 못했습니다.', {
                applicationSrl: application.srl,
                error: getErrorMessage(error),
            });
        } finally {
            setIsSaving(false);
        }
    };

    const loadSecretStorages = async () => {
        setSecretStorageError('');
        try {
            const result = await fetchSecretStorages({ path: { applicationSrl: application.srl } });
            setSecretStorageResult({
                applicationSrl: application.srl,
                secretStorages: normalizeSecretStorages(result),
            });
        } catch (error) {
            setSecretStorageError('시크릿 저장소 목록을 불러오지 못했습니다.');
            toast.error('시크릿 저장소 목록을 불러오지 못했습니다.', {
                applicationSrl: application.srl,
                error: getErrorMessage(error),
            });
        }
    };

    const submitResource = (formData: FormData) => {
        if (!editor) return;
        const applicationSrl = application.srl;

        void runMutation(async () => {
            switch (editor.kind) {
                case 'project': {
                    if (!application.project) throw new Error('연결된 프로젝트가 없습니다.');
                    const body: ProjectModify = {
                        name: getText(formData, 'name'),
                        branch: getText(formData, 'branch'),
                        dockerfilePath: getText(formData, 'dockerfilePath'),
                    };
                    await modifyApplicationProject.request({
                        path: { applicationSrl, projectSrl: application.project.srl },
                        body,
                    });
                    return;
                }
                case 'deployment': {
                    if (!application.deployment) throw new Error('배포 정보가 없습니다.');
                    const etcMap = getJsonRecord(formData, 'etcMap');
                    if (getRollingUpdateEnabled(formData)) {
                        const maxUnavailable = getNonNegativeInteger(formData, 'maxUnavailable');
                        const maxSurge = getNonNegativeInteger(formData, 'maxSurge');
                        if (maxUnavailable === 0 && maxSurge === 0) {
                            throw new Error('maxUnavailable과 maxSurge 중 하나는 1 이상이어야 합니다.');
                        }
                        etcMap.strategy = {
                            type: 'RollingUpdate',
                            rollingUpdate: { maxUnavailable, maxSurge },
                        };
                    } else if (isRecord(etcMap.strategy) && etcMap.strategy.type === 'RollingUpdate') {
                        delete etcMap.strategy;
                    }
                    const body: DeploymentModify = {
                        replicas: getNumber(formData, 'replicas'),
                        terminationGracePeriodSeconds: getNumber(formData, 'terminationGracePeriodSeconds'),
                        etcMap,
                    };
                    await modifyApplicationDeployment.request({
                        path: { applicationSrl },
                        body,
                    });
                    return;
                }
                case 'container': {
                    const container = editor.initial?.container;
                    const bodyFields = {
                        image: getText(formData, 'image'),
                        entrypoints: getLines(formData, 'entrypoints'),
                        args: getLines(formData, 'args'),
                        ...getContainerMaps(formData, container),
                    };
                    if (container) {
                        const body: ContainerModify = bodyFields;
                        await modifyApplicationContainer.request({
                            path: {
                                applicationSrl,
                                deploymentSrl: container.deploymentSrl,
                                containerSrl: container.srl,
                            },
                            body,
                        });
                    } else {
                        if (!application.deployment) throw new Error('배포 정보가 없습니다.');
                        const body: ContainerSave = {
                            ...bodyFields,
                            name: getText(formData, 'name'),
                        };
                        await saveApplicationContainer.request({
                            path: {
                                applicationSrl,
                                deploymentSrl: application.deployment.srl,
                            },
                            body,
                        });
                    }
                    return;
                }
                case 'service': {
                    const bodyFields = {
                        serviceType: getServiceType(getText(formData, 'serviceType')),
                        protocolType: 'TCP' as const,
                        port: getNumber(formData, 'port'),
                        targetPort: getNumber(formData, 'targetPort'),
                        nodePort: getOptionalNumber(formData, 'nodePort'),
                    };
                    if (editor.initial?.service) {
                        const body: ServiceModify = bodyFields;
                        await modifyApplicationService.request({
                            path: { applicationSrl, serviceSrl: editor.initial.service.srl },
                            body,
                        });
                    } else {
                        const body: ServiceSave = {
                            ...bodyFields,
                            name: getText(formData, 'name'),
                        };
                        await saveApplicationService.request({ path: { applicationSrl }, body });
                    }
                    return;
                }
                case 'volume': {
                    const body: VolumeSave = {
                        name: getText(formData, 'name'),
                        sourceType: getVolumeSourceType(getText(formData, 'sourceType')),
                        sourceName: getText(formData, 'sourceName'),
                        sourceKey: getText(formData, 'sourceKey'),
                    };
                    await saveApplicationVolume.request({ path: { applicationSrl }, body });
                    return;
                }
                case 'environment': {
                    const body: EnvironmentSave = {
                        name: getText(formData, 'name'),
                        value: getText(formData, 'value'),
                    };
                    await saveApplicationEnvironment.request({ path: { applicationSrl }, body });
                    return;
                }
                case 'label': {
                    const body: LabelSave = {
                        locationType: getLabelLocationType(getText(formData, 'locationType')),
                        field: getText(formData, 'field'),
                        value: getText(formData, 'value'),
                    };
                    await saveApplicationLabel.request({ path: { applicationSrl }, body });
                    return;
                }
                case 'secret-storage': {
                    const body: SecretStorageSave = {
                        name: getText(formData, 'name'),
                        path: getText(formData, 'path'),
                        fileName: getText(formData, 'fileName'),
                        formType: getSecretFormType(getText(formData, 'formType')),
                    };
                    await postSecretStorage.request({ path: { applicationSrl }, body });
                    await loadSecretStorages();
                    return;
                }
                case 'volume-mount': {
                    const body: VolumeMountSave = {
                        containerSrl: getNumber(formData, 'containerSrl'),
                        volumeSrl: getNumber(formData, 'volumeSrl'),
                        path: getText(formData, 'path'),
                        subPath: getText(formData, 'subPath') || null,
                        readOnly: formData.get('readOnly') === 'on',
                    };
                    await saveVolumeMount.request({ body });
                }
            }
        }, '애플리케이션 자원을 저장했습니다.');
    };

    const removeResource = (operation: () => Promise<unknown>, resourceName: string) => {
        if (!window.confirm(`${resourceName}을(를) 삭제할까요? 이 작업은 되돌릴 수 없습니다.`)) return;
        void runMutation(operation, `${resourceName}을(를) 삭제했습니다.`);
    };

    const deployment = application.deployment;
    const containers = deployment?.containers ?? [];
    const volumes = application.volumes ?? [];
    const project = application.project;
    const secretStorages =
        secretStorageResult?.applicationSrl === application.srl
            ? secretStorageResult.secretStorages
            : application.secretStorages;
    const mounts = volumes.flatMap((volume) =>
        volume.mounts.map((mount) => ({
            ...mount,
            volumeName: volume.name,
            containerName: containers.find((container) => container.srl === mount.containerSrl)?.name,
        })),
    );

    return (
        <div className="space-y-5">
            <header className="flex items-start gap-4 rounded-[28px] bg-white px-5 py-5 shadow-[0_8px_30px_rgba(58,74,52,0.045)] sm:px-7">
                <button
                    type="button"
                    onClick={onBack}
                    disabled={isSaving}
                    className="mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#778174] transition hover:bg-[#edf1e8] disabled:opacity-50"
                    aria-label="애플리케이션 목록으로 돌아가기"
                >
                    <ArrowLeft className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#91a184]">
                        Application · {application.srl}
                    </p>
                    <h2
                        id="application-detail-title"
                        className="mt-1 truncate text-2xl font-bold tracking-tight text-[#3d493a]"
                    >
                        {application.name}
                    </h2>
                    <p className="mt-1 text-sm text-[#858e80]">
                        {application.comment || '설명이 등록되지 않았습니다.'}
                    </p>
                </div>
            </header>

            <section className="overflow-hidden rounded-[28px] bg-white shadow-[0_8px_30px_rgba(58,74,52,0.045)]">
                <nav
                    className="flex gap-1 overflow-x-auto border-b border-[#edf0e9] px-4 py-3 sm:px-7"
                    aria-label="애플리케이션 자원 종류"
                >
                    {RESOURCE_TABS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                                setActiveTab(tab.id);
                                setEditor(null);
                                if (tab.id === 'secret-storages') void loadSecretStorages();
                            }}
                            className={`shrink-0 rounded-full px-3 py-2 text-xs font-semibold transition ${
                                activeTab === tab.id
                                    ? 'bg-[#eaf0e4] text-[#58704f]'
                                    : 'text-[#899283] hover:bg-[#f1f4ee] hover:text-[#5f6b59]'
                            }`}
                            aria-pressed={activeTab === tab.id}
                        >
                            {tab.label}
                        </button>
                    ))}
                </nav>

                <div className="px-5 py-6 sm:px-7">
                    {editor ? (
                        <section className="mx-auto max-w-xl">
                            <div className="mb-5">
                                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#91a184]">
                                    Manage resources
                                </p>
                                <h3 className="mt-1 text-lg font-bold text-[#465342]">{getEditorTitle(editor)}</h3>
                            </div>
                            <ApplicationResourceForm
                                kind={editor.kind}
                                initial={editor.initial}
                                containers={containers}
                                volumes={volumes}
                                isSaving={isSaving}
                                onCancel={() => setEditor(null)}
                                onSubmit={submitResource}
                            />
                        </section>
                    ) : (
                        <>
                            {activeTab === 'overview' && (
                                <div className="space-y-7">
                                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                        <Summary label="네임스페이스" value={application.namespace} />
                                        <Summary label="버전" value={application.version} />
                                        <Summary label="복제본" value={String(deployment?.replicas ?? 0)} />
                                        <Summary
                                            label="자원"
                                            value={String(
                                                (deployment?.containers.length ?? 0) +
                                                    application.services.length +
                                                    volumes.length +
                                                    application.environments.length +
                                                    application.labels.length +
                                                    secretStorages.length,
                                            )}
                                        />
                                    </div>
                                    <section className="rounded-3xl bg-linear-to-br from-[#eef4e8] via-[#f6f7f0] to-[#f8f2e9] p-5 sm:p-6">
                                        <div className="flex items-start gap-4">
                                            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/80 text-[#829775]">
                                                <Sprout className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-bold text-[#4c5a46]">
                                                    애플리케이션 자원 관리
                                                </h3>
                                                <p className="mt-1 max-w-2xl text-xs leading-5 text-[#84907d]">
                                                    상단 메뉴에서 프로젝트와 배포 설정, 컨테이너, 서비스, 볼륨 및 환경
                                                    변수를 관리할 수 있습니다. 변경 사항은 API 저장이 완료된 뒤 최신
                                                    상태로 갱신됩니다.
                                                </p>
                                            </div>
                                        </div>
                                    </section>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <SummaryPanel
                                            icon={<GitBranch className="h-4 w-4" />}
                                            title="소스 프로젝트"
                                            value={
                                                application.project
                                                    ? `${application.project.owner}/${application.project.name}`
                                                    : '연결된 프로젝트가 없습니다.'
                                            }
                                        />
                                        <SummaryPanel
                                            icon={<Network className="h-4 w-4" />}
                                            title="서비스 포트"
                                            value={
                                                application.services
                                                    .map(
                                                        (service) =>
                                                            `${service.name} ${service.port} → ${service.targetPort}`,
                                                    )
                                                    .join(' · ') || '등록된 서비스가 없습니다.'
                                            }
                                        />
                                        <SummaryPanel
                                            icon={<Layers3 className="h-4 w-4" />}
                                            title="컨테이너"
                                            value={
                                                containers.map((container) => container.name).join(' · ') ||
                                                '등록된 컨테이너가 없습니다.'
                                            }
                                        />
                                        <SummaryPanel
                                            icon={<Box className="h-4 w-4" />}
                                            title="볼륨"
                                            value={
                                                volumes.map((volume) => volume.name).join(' · ') ||
                                                '등록된 볼륨이 없습니다.'
                                            }
                                        />
                                    </div>
                                </div>
                            )}

                            {activeTab === 'project' && (
                                <ResourceSection
                                    title="소스 프로젝트"
                                    description="빌드에 사용할 저장소와 Dockerfile 경로를 관리합니다."
                                    canAdd={false}
                                    onAdd={() => undefined}
                                >
                                    {project ? (
                                        <ResourceRow
                                            title={`${project.owner}/${project.name}`}
                                            detail={`${project.branch} · ${project.dockerfilePath}`}
                                            onEdit={() =>
                                                setEditor({
                                                    kind: 'project',
                                                    initial: { project },
                                                })
                                            }
                                        />
                                    ) : (
                                        <EmptyMessage>연결된 프로젝트가 없습니다.</EmptyMessage>
                                    )}
                                </ResourceSection>
                            )}

                            {activeTab === 'deployment-containers' && (
                                <div className="space-y-8">
                                    <ResourceSection
                                        title="배포 설정"
                                        description="애플리케이션의 실행 복제본 수를 조정합니다."
                                        canAdd={false}
                                        onAdd={() => undefined}
                                    >
                                        {deployment ? (
                                            <div key={deployment.srl} className="rounded-2xl bg-[#f3f5f0] p-4">
                                                <ResourceRow
                                                    title={`복제본 ${deployment.replicas}개`}
                                                    detail={`자비로운 종료 ${deployment.terminationGracePeriodSeconds}초 후`}
                                                    onEdit={() =>
                                                        setEditor({
                                                            kind: 'deployment',
                                                            initial: {
                                                                replicas: deployment.replicas,
                                                                terminationGracePeriodSeconds:
                                                                    deployment.terminationGracePeriodSeconds,
                                                                deploymentEtcMap: deployment.etcMap,
                                                            },
                                                        })
                                                    }
                                                />
                                                <div className="mt-4 grid gap-3 border-t border-[#e4e9df] pt-4">
                                                    <JsonMapPreview
                                                        label="Deployment etcMap"
                                                        value={deployment.etcMap ?? {}}
                                                    />
                                                </div>
                                            </div>
                                        ) : (
                                            <EmptyMessage>배포 정보가 없습니다.</EmptyMessage>
                                        )}
                                    </ResourceSection>
                                    <ResourceSection
                                        title="컨테이너"
                                        description="배포에서 실행할 컨테이너 이미지와 실행 설정을 관리합니다."
                                        onAdd={() => setEditor({ kind: 'container' })}
                                        addDisabled={!deployment}
                                    >
                                        {containers.length ? (
                                            containers.map((container) => (
                                                <div key={container.srl} className="rounded-2xl bg-[#f3f5f0] p-4">
                                                    <ResourceRow
                                                        title={container.name}
                                                        detail={container.image}
                                                        onEdit={() =>
                                                            setEditor({
                                                                kind: 'container',
                                                                initial: { container },
                                                            })
                                                        }
                                                        onDelete={() =>
                                                            removeResource(
                                                                () =>
                                                                    deleteApplicationContainer.request({
                                                                        path: {
                                                                            applicationSrl: application.srl,
                                                                            deploymentSrl: container.deploymentSrl,
                                                                            containerSrl: container.srl,
                                                                        },
                                                                    }),
                                                                container.name,
                                                            )
                                                        }
                                                        isSaving={isSaving}
                                                    />
                                                    <div className="mt-4 grid gap-3 border-t border-[#e4e9df] pt-4 sm:grid-cols-2">
                                                        <div className="flex flex-col gap-4">
                                                            <ContainerValue
                                                                label="이미지 풀 정책"
                                                                value={container.imagePullPolicy ?? '-'}
                                                            />
                                                            <ContainerValue
                                                                label="시작 명령어"
                                                                value={formatCommand(container.entrypoints)}
                                                            />
                                                            <ContainerValue
                                                                label="인자"
                                                                value={formatCommand(container.args)}
                                                            />
                                                        </div>
                                                        <JsonMapPreview
                                                            label="리소스 요청 및 제한"
                                                            value={container.resourceMap}
                                                        />
                                                        <JsonMapPreview
                                                            label="프로브 설정"
                                                            value={container.probeMap}
                                                        />
                                                        <JsonMapPreview
                                                            label="기타 설정 (포트 등)"
                                                            value={container.etcMap}
                                                        />
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <EmptyMessage>
                                                {deployment
                                                    ? '등록된 컨테이너가 없습니다.'
                                                    : '배포 정보가 없어 컨테이너를 추가할 수 없습니다.'}
                                            </EmptyMessage>
                                        )}
                                    </ResourceSection>
                                </div>
                            )}

                            {activeTab === 'services' && (
                                <ResourceSection
                                    title="서비스"
                                    description="네트워크 접근 방식과 포트 연결을 관리합니다."
                                    onAdd={() => setEditor({ kind: 'service' })}
                                >
                                    {application.services.length ? (
                                        application.services.map((service) => (
                                            <ResourceRow
                                                key={service.srl}
                                                title={service.name}
                                                detail={`${service.serviceType} · ${service.port} → ${service.targetPort}${
                                                    service.nodePort ? ` · Node ${service.nodePort}` : ''
                                                }`}
                                                onEdit={() => setEditor({ kind: 'service', initial: { service } })}
                                                onDelete={() =>
                                                    removeResource(
                                                        () =>
                                                            deleteApplicationService.request({
                                                                path: {
                                                                    applicationSrl: application.srl,
                                                                    serviceSrl: service.srl,
                                                                },
                                                            }),
                                                        service.name,
                                                    )
                                                }
                                                isSaving={isSaving}
                                            />
                                        ))
                                    ) : (
                                        <EmptyMessage>등록된 서비스가 없습니다.</EmptyMessage>
                                    )}
                                </ResourceSection>
                            )}

                            {activeTab === 'volumes-mounts' && (
                                <div className="space-y-8">
                                    <ResourceSection
                                        title="볼륨"
                                        description="애플리케이션에서 참조할 ConfigMap 또는 Secret 볼륨을 관리합니다."
                                        onAdd={() => setEditor({ kind: 'volume' })}
                                    >
                                        {volumes.length ? (
                                            volumes.map((volume) => (
                                                <ResourceRow
                                                    key={volume.srl}
                                                    title={volume.name}
                                                    detail={`${volume.sourceType} · ${volume.sourceName} [ ${volume.sourceKey} ]`}
                                                    onDelete={() =>
                                                        removeResource(
                                                            () =>
                                                                deleteApplicationVolume.request({
                                                                    path: {
                                                                        applicationSrl: application.srl,
                                                                        volumeSrl: volume.srl,
                                                                    },
                                                                }),
                                                            volume.name,
                                                        )
                                                    }
                                                    isSaving={isSaving}
                                                />
                                            ))
                                        ) : (
                                            <EmptyMessage>등록된 볼륨이 없습니다.</EmptyMessage>
                                        )}
                                    </ResourceSection>

                                    <ResourceSection
                                        title="볼륨 마운트"
                                        description="등록된 볼륨을 컨테이너 내부 경로에 연결합니다."
                                        onAdd={() => setEditor({ kind: 'volume-mount' })}
                                        addDisabled={!volumes.length || !containers.length}
                                    >
                                        {mounts.length ? (
                                            mounts.map((mount) => (
                                                <ResourceRow
                                                    key={`${mount.volumeSrl}-${mount.containerSrl}-${mount.path}`}
                                                    title={`${mount.volumeName} → ${mount.path}`}
                                                    detail={`컨테이너: ${mount.containerName ?? mount.containerSrl}`}
                                                    onDelete={() =>
                                                        removeResource(
                                                            () =>
                                                                deleteVolumeMount.request({
                                                                    query: {
                                                                        volumeSrl: mount.volumeSrl,
                                                                        mountSrl: mount.srl,
                                                                    },
                                                                }),
                                                            `${mount.volumeName} -> ${mount.path}`,
                                                        )
                                                    }
                                                />
                                            ))
                                        ) : (
                                            <EmptyMessage>등록된 볼륨 마운트가 없습니다.</EmptyMessage>
                                        )}
                                    </ResourceSection>
                                </div>
                            )}

                            {activeTab === 'environments-labels' && (
                                <div className="space-y-8">
                                    <ResourceSection
                                        title="환경 변수"
                                        description="컨테이너 실행 시 전달할 환경 변수와 값을 관리합니다."
                                        onAdd={() => setEditor({ kind: 'environment' })}
                                    >
                                        {application.environments.length ? (
                                            application.environments.map((environment) => (
                                                <ResourceRow
                                                    key={environment.srl}
                                                    title={environment.name}
                                                    detail={environment.value}
                                                    onDelete={() =>
                                                        removeResource(
                                                            () =>
                                                                deleteApplicationEnvironment.request({
                                                                    path: {
                                                                        applicationSrl: application.srl,
                                                                        environmentSrl: environment.srl,
                                                                    },
                                                                }),
                                                            environment.name,
                                                        )
                                                    }
                                                    isSaving={isSaving}
                                                />
                                            ))
                                        ) : (
                                            <EmptyMessage>등록된 환경 변수가 없습니다.</EmptyMessage>
                                        )}
                                    </ResourceSection>

                                    <ResourceSection
                                        title="레이블"
                                        description="Deployment, Selector, Template, Service에 적용할 레이블을 관리합니다."
                                        onAdd={() => setEditor({ kind: 'label' })}
                                    >
                                        {application.labels.length ? (
                                            application.labels.map((label) => (
                                                <ResourceRow
                                                    key={label.srl}
                                                    title={`${label.field}=${label.value}`}
                                                    detail={label.locationType}
                                                    onDelete={() =>
                                                        removeResource(
                                                            () =>
                                                                deleteApplicationLabel.request({
                                                                    path: {
                                                                        applicationSrl: application.srl,
                                                                        labelSrl: label.srl,
                                                                    },
                                                                }),
                                                            label.field,
                                                        )
                                                    }
                                                    isSaving={isSaving}
                                                />
                                            ))
                                        ) : (
                                            <EmptyMessage>등록된 레이블이 없습니다.</EmptyMessage>
                                        )}
                                    </ResourceSection>
                                </div>
                            )}

                            {activeTab === 'secret-storages' && (
                                <ResourceSection
                                    title="시크릿 저장소"
                                    description="애플리케이션에서 사용할 시크릿 저장소를 추가하고 조회합니다."
                                    onAdd={() => setEditor({ kind: 'secret-storage' })}
                                >
                                    {isLoadingSecretStorages ? (
                                        <EmptyMessage>시크릿 저장소 목록을 불러오는 중입니다.</EmptyMessage>
                                    ) : secretStorageError ? (
                                        <p
                                            className="rounded-2xl bg-[#fbefec] px-4 py-3 text-xs text-[#a56f66]"
                                            role="alert"
                                        >
                                            {secretStorageError}
                                        </p>
                                    ) : secretStorages.length ? (
                                        secretStorages.map((secretStorage) => (
                                            <ResourceRow
                                                key={`${secretStorage.name}-${secretStorage.path}`}
                                                title={secretStorage.name}
                                                detail={`${secretStorage.path} · ${secretStorage.fileName} · ${secretStorage.formType}`}
                                                onDelete={() =>
                                                    removeResource(
                                                        () =>
                                                            deleteSecretStorage.request({
                                                                path: {
                                                                    applicationSrl: application.srl,
                                                                    secretStorageSrl: secretStorage.srl,
                                                                },
                                                            }),
                                                        secretStorage.name,
                                                    )
                                                }
                                                isSaving={isSaving}
                                            />
                                        ))
                                    ) : (
                                        <EmptyMessage>등록된 시크릿 저장소가 없습니다.</EmptyMessage>
                                    )}
                                </ResourceSection>
                            )}
                        </>
                    )}
                </div>
            </section>
        </div>
    );
}

function getEditorTitle(editor: ResourceEditorState): string {
    const isEditing = Boolean(
        editor.initial?.project ||
        editor.initial?.container ||
        editor.initial?.service ||
        editor.initial?.replicas !== undefined,
    );
    const resourceNames: Record<ResourceFormKind, string> = {
        project: '프로젝트',
        deployment: '배포 설정',
        container: '컨테이너',
        service: '서비스',
        volume: '볼륨',
        environment: '환경 변수',
        label: '레이블',
        'secret-storage': '시크릿 저장소',
        'volume-mount': '볼륨 마운트',
    };
    return `${resourceNames[editor.kind]} ${isEditing ? '변경' : '추가'}`;
}

function Summary({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-2xl bg-[#f0f4eb] px-4 py-3">
            <p className="text-[10px] font-semibold text-[#929b8b]">{label}</p>
            <p className="mt-1 truncate text-sm font-bold text-[#52604d]">{value}</p>
        </div>
    );
}

function SummaryPanel({ icon, title, value }: { icon: ReactNode; title: string; value: string }) {
    return (
        <section className="min-w-0 rounded-2xl bg-[#f3f5f0] p-4">
            <h3 className="flex items-center gap-2 text-xs font-bold text-[#687463]">
                <span className="text-[#849a78]">{icon}</span>
                {title}
            </h3>
            <p className="mt-2 wrap-break-word text-xs leading-5 text-[#879080]">{value}</p>
        </section>
    );
}

function formatCommand(command: string[]): string {
    return command.length ? command.join(' ') : '설정되지 않음';
}

function ContainerValue({ label, value }: { label: string; value: string }) {
    return (
        <div className="min-w-0">
            <p className="text-[10px] font-semibold text-[#929b8b]">{label}</p>
            <p className="mt-1 break-all font-mono text-xs leading-5 text-[#596653]">{value}</p>
        </div>
    );
}

function JsonMapPreview({ label, value }: { label: string; value: Record<string, unknown> }) {
    console.log(label, value);
    const formattedValue = JSON.stringify(value, null, 2);
    return (
        <div className="min-w-0">
            <p className="text-[10px] font-semibold text-[#929b8b]">{label}</p>
            <pre className="mt-1 overflow-auto whitespace-pre-wrap break-all rounded-xl bg-white/80 p-3 font-mono text-[11px] leading-5 text-[#596653]">
                {formattedValue === '{}' ? '설정되지 않음' : formattedValue}
            </pre>
        </div>
    );
}

function ResourceSection({
    title,
    description,
    children,
    onAdd,
    addDisabled = false,
    canAdd = true,
}: {
    title: string;
    description: string;
    children: ReactNode;
    onAdd: () => void;
    addDisabled?: boolean;
    canAdd?: boolean;
}) {
    return (
        <section>
            <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                    <h3 className="text-lg font-bold text-[#465342]">{title}</h3>
                    <p className="mt-1 text-xs leading-5 text-[#929a8e]">{description}</p>
                </div>
                {canAdd && (
                    <button
                        type="button"
                        onClick={onAdd}
                        disabled={addDisabled}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#6f8a61] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5f7952] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        추가
                    </button>
                )}
            </div>
            <div className="space-y-2">{children}</div>
        </section>
    );
}

function ResourceRow({
    title,
    detail,
    onEdit,
    onDelete,
    isSaving = false,
}: {
    title: string;
    detail: string;
    onEdit?: () => void;
    onDelete?: () => void;
    isSaving?: boolean;
}) {
    return (
        <article className="flex min-w-0 items-center justify-between gap-3 rounded-2xl bg-[#f3f5f0] px-4 py-3">
            <div className="min-w-0">
                <p className="break-all text-sm font-semibold text-[#4c5948]">{title}</p>
                <p className="mt-1 break-all text-xs leading-5 text-[#879080]">{detail}</p>
            </div>
            {(onEdit || onDelete) && (
                <div className="flex shrink-0 items-center gap-1">
                    {onEdit && (
                        <button
                            type="button"
                            onClick={onEdit}
                            disabled={isSaving}
                            className="grid h-9 w-9 place-items-center rounded-full text-[#849a78] transition hover:bg-white disabled:opacity-50"
                            aria-label={`${title} 변경`}
                        >
                            <Pencil className="h-4 w-4" />
                        </button>
                    )}
                    {onDelete && (
                        <button
                            type="button"
                            onClick={onDelete}
                            disabled={isSaving}
                            className="grid h-9 w-9 place-items-center rounded-full text-[#ae8177] transition hover:bg-[#fbefec] disabled:opacity-50"
                            aria-label={`${title} 삭제`}
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                    )}
                </div>
            )}
        </article>
    );
}

function EmptyMessage({ children }: { children: ReactNode }) {
    return <div className="rounded-2xl bg-[#f6f7f3] px-4 py-8 text-center text-sm text-[#929a8e]">{children}</div>;
}
