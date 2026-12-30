import type {
    Container,
    Environment,
    Label,
    Project,
    SecretStorage,
    Service,
    Volume,
    VolumeMount,
} from '@apis/app/resource.model';
import { type SubmitEvent, useState } from 'react';
import { asRecord } from './application-resource-form-data';

export type ResourceFormKind =
    | 'project'
    | 'deployment'
    | 'container'
    | 'service'
    | 'volume'
    | 'environment'
    | 'label'
    | 'secret-storage'
    | 'volume-mount';

export interface ResourceFormInitial {
    project?: Project;
    replicas?: number;
    terminationGracePeriodSeconds?: number;
    deploymentEtcMap?: Record<string, unknown>;
    container?: Container;
    service?: Service;
    volume?: Volume;
    environment?: Environment;
    label?: Label;
    secretStorage?: SecretStorage;
    volumeMount?: VolumeMount;
}

interface ApplicationResourceFormProps {
    kind: ResourceFormKind;
    initial?: ResourceFormInitial;
    containers: Container[];
    volumes: Volume[];
    isSaving: boolean;
    onCancel: () => void;
    onSubmit: (formData: FormData) => void;
}

const FIELD_STYLE =
    'mt-1.5 w-full rounded-xl border border-[#dfe7da] bg-white px-3 py-2.5 text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]';
const LABEL_STYLE = 'block mt-1 text-xs font-semibold text-[#626d5d]';

function linesToText(lines: string[] | undefined): string {
    return lines?.join('\n') ?? '';
}

function getNestedValue(map: Record<string, unknown> | undefined, ...keys: string[]): unknown {
    let current: unknown = map;
    for (const key of keys) {
        current = asRecord(current)[key];
    }
    return current;
}

function getNestedText(map: Record<string, unknown> | undefined, ...keys: string[]): string {
    const value = getNestedValue(map, ...keys);
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

function getContainerPorts(map: Record<string, unknown> | undefined): string {
    const ports = getNestedValue(map, 'ports');
    if (!Array.isArray(ports)) return '';
    return ports
        .map((port) => asRecord(port).containerPort)
        .filter((port): port is number => typeof port === 'number')
        .join('\n');
}

function getNonRollingUpdateSettings(settings: Record<string, unknown> | undefined): Record<string, unknown> {
    const remainingSettings = { ...settings };
    const strategy = asRecord(remainingSettings.strategy);
    if (strategy.type === 'RollingUpdate') delete remainingSettings.strategy;
    return remainingSettings;
}

export default function ApplicationResourceForm({
    kind,
    initial,
    containers,
    volumes,
    isSaving,
    onCancel,
    onSubmit,
}: ApplicationResourceFormProps) {
    const [isRollingUpdateEnabled, setIsRollingUpdateEnabled] = useState(
        getNestedText(initial?.deploymentEtcMap, 'strategy', 'type') === 'RollingUpdate',
    );
    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        onSubmit(new FormData(event.currentTarget));
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {kind === 'project' && (
                <>
                    <Field label="프로젝트 이름" name="name" defaultValue={initial?.project?.name} required />
                    <Field label="브랜치" name="branch" defaultValue={initial?.project?.branch} required />
                    <Field
                        label="Dockerfile 경로"
                        name="dockerfilePath"
                        defaultValue={initial?.project?.dockerfilePath}
                        required
                    />
                </>
            )}

            {kind === 'deployment' && (
                <>
                    <div className="grid grid-cols-2 gap-4">
                        <Field
                            label="복제본 수"
                            name="replicas"
                            type="number"
                            min={1}
                            defaultValue={initial?.replicas ?? 1}
                            required
                        />
                        <Field
                            label="자비로운 종료 초"
                            name="terminationGracePeriodSeconds"
                            type="number"
                            min={10}
                            defaultValue={initial?.terminationGracePeriodSeconds ?? 60}
                            required
                        />
                    </div>
                    <TextAreaField
                        label="기타 추가 설정 (JSON 객체)"
                        name="etcMap"
                        defaultValue={JSON.stringify(getNonRollingUpdateSettings(initial?.deploymentEtcMap), null, 2)}
                        placeholder={'{\n  "revisionHistoryLimit": 5\n}'}
                    />
                    <p className="-mt-3 text-xs leading-5 text-[#636a5f]">
                        RollingUpdate 전략은 아래 옵션에서 설정합니다. 그 외 추가 설정을 JSON 객체로 입력하세요.
                    </p>
                    <fieldset className="space-y-3 rounded-2xl bg-[#f3f5f0] p-4">
                        <legend className="px-1 text-xs font-semibold text-[#626d5d]">RollingUpdate 전략</legend>
                        <div className="flex flex-wrap gap-5">
                            <label className="flex items-center gap-2 text-sm text-[#52604d]">
                                <input
                                    type="radio"
                                    name="rollingUpdateEnabled"
                                    value="enabled"
                                    checked={isRollingUpdateEnabled}
                                    onChange={() => setIsRollingUpdateEnabled(true)}
                                />
                                활성화
                            </label>
                            <label className="flex items-center gap-2 text-sm text-[#52604d]">
                                <input
                                    type="radio"
                                    name="rollingUpdateEnabled"
                                    value="disabled"
                                    checked={!isRollingUpdateEnabled}
                                    onChange={() => setIsRollingUpdateEnabled(false)}
                                />
                                비활성화
                            </label>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field
                                label="최대 비가용 복제본 (maxUnavailable)"
                                name="maxUnavailable"
                                type="number"
                                min={0}
                                defaultValue={
                                    getNestedText(
                                        initial?.deploymentEtcMap,
                                        'strategy',
                                        'rollingUpdate',
                                        'maxUnavailable',
                                    ) || 0
                                }
                                disabled={!isRollingUpdateEnabled}
                                required={isRollingUpdateEnabled}
                            />
                            <Field
                                label="최대 추가 복제본 (maxSurge)"
                                name="maxSurge"
                                type="number"
                                min={0}
                                defaultValue={
                                    getNestedText(initial?.deploymentEtcMap, 'strategy', 'rollingUpdate', 'maxSurge') ||
                                    1
                                }
                                disabled={!isRollingUpdateEnabled}
                                required={isRollingUpdateEnabled}
                            />
                        </div>
                    </fieldset>
                </>
            )}

            {kind === 'container' && (
                <>
                    {!initial?.container && <Field label="컨테이너 이름" name="name" required />}
                    <Field label="이미지" name="image" defaultValue={initial?.container?.image} required />
                    <div className="space-y-1">
                        <label className="flex items-center gap-2 text-sm text-[#52604d]">
                            <input
                                type="checkbox"
                                name="initialized"
                                defaultChecked={initial?.container?.initialized ?? false}
                                aria-describedby="initialized-description"
                                className="h-4 w-4 rounded border-[#dfe7da] accent-[#6f8a61]"
                            />
                            초기화 컨테이너(initContainer)로 실행
                        </label>
                        <p id="initialized-description" className="text-xs leading-5 text-[#636a5f]">
                            일반 컨테이너보다 먼저 실행되며, 작업을 마치고 종료되어야 다음 컨테이너가 시작됩니다.
                        </p>
                    </div>
                    <TextAreaField
                        label="시작 명령어 (줄마다 하나씩)"
                        name="entrypoints"
                        defaultValue={linesToText(initial?.container?.entrypoints)}
                    />
                    <TextAreaField
                        label="인자 (줄마다 하나씩)"
                        name="args"
                        defaultValue={linesToText(initial?.container?.args)}
                    />
                    <fieldset className="space-y-1 rounded-2xl bg-[#f3f5f0] p-4">
                        <p className="mb-2 text-sm font-bold text-[#53604e]">리소스 요청 및 제한</p>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field
                                label="요청 CPU"
                                name="resource.requests.cpu"
                                defaultValue={getNestedText(initial?.container?.resourceMap, 'requests', 'cpu')}
                                placeholder="50m"
                            />
                            <Field
                                label="요청 메모리"
                                name="resource.requests.memory"
                                defaultValue={getNestedText(initial?.container?.resourceMap, 'requests', 'memory')}
                                placeholder="64Mi"
                            />
                            <Field
                                label="제한 CPU"
                                name="resource.limits.cpu"
                                defaultValue={getNestedText(initial?.container?.resourceMap, 'limits', 'cpu')}
                                placeholder="200m"
                            />
                            <Field
                                label="제한 메모리"
                                name="resource.limits.memory"
                                defaultValue={getNestedText(initial?.container?.resourceMap, 'limits', 'memory')}
                                placeholder="128Mi"
                            />
                        </div>
                        <p className="text-xs leading-5 text-[#636a5f]">
                            CPU는 50m, 메모리는 64Mi처럼 Kubernetes 단위를 입력할 수 있습니다.
                        </p>
                    </fieldset>

                    <fieldset className="space-y-4 rounded-2xl bg-[#f3f5f0] p-4">
                        <p className="mb-2 text-sm font-bold text-[#53604e]">헬스 프로브</p>
                        {(['startupProbe', 'readinessProbe', 'livenessProbe'] as const).map((probeName) => (
                            <div key={probeName} className="space-y-1">
                                <h4 className="text-xs font-semibold text-[#626d5d]">
                                    {probeName.replace('Probe', '')}
                                </h4>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <Field
                                        label="경로"
                                        name={`probe.${probeName}.httpGet.path`}
                                        defaultValue={getNestedText(
                                            initial?.container?.probeMap,
                                            probeName,
                                            'httpGet',
                                            'path',
                                        )}
                                        placeholder="/"
                                    />
                                    <Field
                                        label="포트"
                                        name={`probe.${probeName}.httpGet.port`}
                                        type="text"
                                        defaultValue={getNestedText(
                                            initial?.container?.probeMap,
                                            probeName,
                                            'httpGet',
                                            'port',
                                        )}
                                        placeholder="http"
                                    />
                                </div>
                                <div className="grid gap-3 sm:grid-cols-4">
                                    <Field
                                        label="초기 지연 (초)"
                                        name={`probe.${probeName}.initialDelaySeconds`}
                                        type="number"
                                        min={0}
                                        defaultValue={getNestedText(
                                            initial?.container?.probeMap,
                                            probeName,
                                            'initialDelaySeconds',
                                        )}
                                    />
                                    <Field
                                        label="검사 주기 (초)"
                                        name={`probe.${probeName}.periodSeconds`}
                                        type="number"
                                        min={1}
                                        defaultValue={getNestedText(
                                            initial?.container?.probeMap,
                                            probeName,
                                            'periodSeconds',
                                        )}
                                    />
                                    <Field
                                        label="타임아웃 (초)"
                                        name={`probe.${probeName}.timeoutSeconds`}
                                        type="number"
                                        min={1}
                                        defaultValue={getNestedText(
                                            initial?.container?.probeMap,
                                            probeName,
                                            'timeoutSeconds',
                                        )}
                                    />
                                    <Field
                                        label="실패 횟수 제한 (회)"
                                        name={`probe.${probeName}.failureThreshold`}
                                        type="number"
                                        min={1}
                                        defaultValue={getNestedText(
                                            initial?.container?.probeMap,
                                            probeName,
                                            'failureThreshold',
                                        )}
                                    />
                                </div>
                            </div>
                        ))}
                    </fieldset>

                    <fieldset className="space-y-3 rounded-2xl bg-[#f3f5f0] p-4">
                        <p className="mb-2 text-sm font-bold text-[#53604e]">정책 및 포트</p>
                        <SelectField
                            label="이미지 풀 정책"
                            name="imagePullPolicy"
                            defaultValue={initial?.container?.imagePullPolicy ?? 'IF_NOT_PRESENT'}
                            options={[
                                ['IF_NOT_PRESENT', 'IfNotPresent'],
                                ['ALWAYS', 'Always'],
                                ['NEVER', 'Never'],
                            ]}
                        />
                        <TextAreaField
                            label="컨테이너 포트 (한 줄에 하나씩)"
                            name="etc.ports"
                            defaultValue={getContainerPorts(initial?.container?.etcMap)}
                            placeholder={'80\n443'}
                        />
                    </fieldset>
                </>
            )}

            {kind === 'service' && (
                <>
                    {!initial?.service && <Field label="서비스 이름" name="name" required />}
                    <SelectField
                        label="서비스 유형"
                        name="serviceType"
                        defaultValue={initial?.service?.serviceType ?? 'CLUSTER_IP'}
                        options={[
                            ['CLUSTER_IP', 'Cluster IP'],
                            ['NODE_PORT', 'Node Port'],
                            ['LOAD_BALANCER', 'Load Balancer'],
                        ]}
                    />
                    <SelectField
                        label="프로토콜"
                        name="protocolType"
                        defaultValue={initial?.service?.protocolType ?? 'TCP'}
                        options={[['TCP', 'TCP']]}
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <Field
                            label="포트"
                            name="port"
                            type="number"
                            min={1}
                            defaultValue={initial?.service?.port}
                            required
                        />
                        <Field
                            label="대상 포트"
                            name="targetPort"
                            type="number"
                            min={1}
                            defaultValue={initial?.service?.targetPort}
                            required
                        />
                    </div>
                    <Field
                        label="Node 포트 (선택)"
                        name="nodePort"
                        type="number"
                        min={1}
                        defaultValue={initial?.service?.nodePort ?? ''}
                    />
                </>
            )}

            {kind === 'volume' && (
                <>
                    <Field label="볼륨 이름" name="name" defaultValue={initial?.volume?.name} required />
                    <SelectField
                        label="소스 유형"
                        name="sourceType"
                        defaultValue={initial?.volume?.sourceType ?? 'CONFIG_MAP'}
                        options={[
                            ['CONFIG_MAP', 'ConfigMap'],
                            ['SECRET', 'Secret'],
                            ['EMPTY_DIR', 'Empty Directory'],
                            ['PERSISTENT_VOLUME_CLAIM', 'Persistent Volume Claim'],
                        ]}
                    />
                    <Field label="서브 이름" name="sourceName" defaultValue={initial?.volume?.sourceName} required />
                    <Field label="조회 키" name="sourceKey" defaultValue={initial?.volume?.sourceKey} />
                </>
            )}

            {kind === 'environment' && (
                <>
                    <Field label="변수 이름" name="name" defaultValue={initial?.environment?.name} required />
                    <Field label="값" name="value" defaultValue={initial?.environment?.value} required />
                </>
            )}

            {kind === 'label' && (
                <>
                    <SelectField
                        label="적용 위치"
                        name="locationType"
                        defaultValue={initial?.label?.locationType ?? 'DEPLOYMENT'}
                        options={[
                            ['DEPLOYMENT', 'Deployment'],
                            ['SELECTOR', 'Selector'],
                            ['TEMPLATE', 'Template'],
                            ['SERVICE', 'Service'],
                        ]}
                    />
                    <Field label="필드 (key)" name="field" defaultValue={initial?.label?.field} required />
                    <Field label="값 (value)" name="value" defaultValue={initial?.label?.value} required />
                </>
            )}

            {kind === 'secret-storage' && (
                <>
                    <Field label="이름" name="name" required />
                    <Field label="소스 경로" name="path" required />
                    <Field label="파일 이름" name="fileName" required />
                    <SelectField
                        label="파일 형식"
                        name="formType"
                        defaultValue="JSON"
                        options={[
                            ['JSON', 'JSON'],
                            ['YAML', 'YAML'],
                            ['KEY_VALUE', 'KEY_VALUE'],
                        ]}
                        required
                    />
                </>
            )}

            {kind === 'volume-mount' && (
                <>
                    <SelectField
                        label="볼륨"
                        name="volumeSrl"
                        defaultValue={initial?.volumeMount?.volumeSrl ?? volumes[0]?.srl}
                        options={volumes.map((volume) => [String(volume.srl), volume.name])}
                        required
                    />
                    <SelectField
                        label="컨테이너"
                        name="containerSrl"
                        defaultValue={initial?.volumeMount?.containerSrl ?? containers[0]?.srl}
                        options={containers.map((container) => [String(container.srl), container.name])}
                        required
                    />
                    <Field
                        label="컨테이너 내 마운트 경로"
                        name="path"
                        defaultValue={initial?.volumeMount?.path}
                        placeholder="/app/config"
                        required
                    />
                    <Field
                        label="볼륨 하위 경로 (선택)"
                        name="subPath"
                        defaultValue={initial?.volumeMount?.subPath ?? ''}
                        placeholder="config/application.yml"
                    />
                    <label className="flex items-center gap-2 text-sm text-[#52604d]">
                        <input
                            type="checkbox"
                            name="readOnly"
                            defaultChecked={initial?.volumeMount?.readOnly ?? false}
                            className="h-4 w-4 rounded border-[#dfe7da] accent-[#6f8a61]"
                        />
                        읽기 전용으로 마운트
                    </label>
                    {(volumes.length === 0 || containers.length === 0) && (
                        <p className="text-xs leading-5 text-[#8a5d50]">
                            마운트를 추가하려면 먼저 볼륨과 컨테이너를 등록해주세요.
                        </p>
                    )}
                </>
            )}

            <div className="flex justify-end gap-2 border-t border-[#edf0e9] pt-4">
                <button
                    type="button"
                    onClick={onCancel}
                    className="rounded-full px-4 py-2.5 text-xs font-semibold text-[#646c61] transition hover:bg-[#f1f4ee]"
                >
                    취소
                </button>
                <button
                    type="submit"
                    disabled={isSaving || (kind === 'volume-mount' && (!volumes.length || !containers.length))}
                    className="rounded-full bg-[#5f7952] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#4f6744] disabled:cursor-wait disabled:opacity-60"
                >
                    {isSaving ? '저장 중…' : initial ? '변경 내용 저장' : '자원 추가'}
                </button>
            </div>
        </form>
    );
}

function Field({
    label,
    name,
    defaultValue,
    required = false,
    type = 'text',
    min,
    placeholder,
    disabled = false,
}: {
    label: string;
    name: string;
    defaultValue?: string | number;
    required?: boolean;
    type?: string;
    min?: number;
    placeholder?: string;
    disabled?: boolean;
}) {
    return (
        <label className={LABEL_STYLE}>
            {label}
            <input
                name={name}
                type={type}
                min={min}
                defaultValue={defaultValue}
                required={required}
                placeholder={placeholder}
                disabled={disabled}
                className={FIELD_STYLE}
            />
        </label>
    );
}

function TextAreaField({
    label,
    name,
    defaultValue,
    required = false,
    placeholder,
}: {
    label: string;
    name: string;
    defaultValue: string;
    required?: boolean;
    placeholder?: string;
}) {
    return (
        <label className={LABEL_STYLE}>
            {label}
            <textarea
                name={name}
                rows={3}
                defaultValue={defaultValue}
                required={required}
                placeholder={placeholder}
                className={`${FIELD_STYLE} resize-y font-mono text-xs`}
            />
        </label>
    );
}

function SelectField({
    label,
    name,
    defaultValue,
    options,
    required = false,
}: {
    label: string;
    name: string;
    defaultValue?: string | number;
    options: string[][];
    required?: boolean;
}) {
    return (
        <label className={LABEL_STYLE}>
            {label}
            <select name={name} defaultValue={defaultValue} required={required} className={FIELD_STYLE}>
                {options.length === 0 ? (
                    <option value="">선택 가능한 항목 없음</option>
                ) : (
                    options.map(([value, name]) => (
                        <option key={value} value={value}>
                            {name}
                        </option>
                    ))
                )}
            </select>
        </label>
    );
}
