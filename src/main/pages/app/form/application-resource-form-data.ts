import type {
    Container,
    ContainerSave,
    ImagePullPolicy,
    LabelLocationType,
    SecretFormType,
    ServiceType,
    VolumeSourceType,
} from '@apis/app/resource.model';

export function getText(formData: FormData, key: string): string {
    return String(formData.get(key) ?? '').trim();
}

export function isRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function getJsonRecord(formData: FormData, key: string): Record<string, unknown> {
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

export function getNonNegativeInteger(formData: FormData, key: string): number {
    const value = getText(formData, key);
    const parsedNumber = Number(value);
    if (!value || !Number.isInteger(parsedNumber) || parsedNumber < 0) {
        throw new Error(`${key}에는 0 이상의 정수를 입력해주세요.`);
    }
    return parsedNumber;
}

export function getRollingUpdateEnabled(formData: FormData): boolean {
    const value = getText(formData, 'rollingUpdateEnabled');
    if (value === 'enabled') return true;
    if (value === 'disabled') return false;
    throw new Error('RollingUpdate 전략 활성화 여부를 선택해주세요.');
}

export function getSecretFormType(value: string): SecretFormType {
    if (value === 'JSON' || value === 'YAML' || value === 'KEY_VALUE') return value;
    throw new Error('올바른 시크릿 저장소 파일 형식을 선택해주세요.');
}

export function getNumber(formData: FormData, key: string): number {
    const parsedNumber = Number(formData.get(key));
    if (!Number.isInteger(parsedNumber) || parsedNumber < 1) {
        throw new Error(`${key}에는 1 이상의 정수를 입력해주세요.`);
    }
    return parsedNumber;
}

export function getOptionalNumber(formData: FormData, key: string): number | null {
    const value = getText(formData, key);
    if (!value) return null;

    const parsedNumber = Number(value);
    if (!Number.isInteger(parsedNumber) || parsedNumber < 1) {
        throw new Error(`${key}에는 1 이상의 정수를 입력하거나 비워두세요.`);
    }
    return parsedNumber;
}

export function getLines(formData: FormData, key: string): string[] {
    return getText(formData, key)
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
}

export function asRecord(value: unknown): Record<string, unknown> {
    return isRecord(value) ? value : {};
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

export function getContainerMaps(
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
        if (Boolean(path) !== Boolean(port)) {
            throw new Error(`${probeName} HTTP 프로브에는 경로와 포트를 모두 입력해주세요.`);
        }

        let updatedProbe = updateNestedRecord(probeMap, probeName, {
            initialDelaySeconds: getOptionalInteger(formData, `probe.${probeName}.initialDelaySeconds`, 0),
            periodSeconds: getOptionalInteger(formData, `probe.${probeName}.periodSeconds`, 1),
            timeoutSeconds: getOptionalInteger(formData, `probe.${probeName}.timeoutSeconds`, 1),
            failureThreshold: getOptionalInteger(formData, `probe.${probeName}.failureThreshold`, 1),
        });
        const existingProbe = asRecord(asRecord(probeMap)[probeName]);
        const updatedHttpGet = updateRecord(existingProbe.httpGet, {
            path: path || undefined,
            // Kubernetes는 포트 번호는 정수로, 포트 이름은 문자열로 받는다
            port: /^\d+$/.test(port) ? Number(port) : port,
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

export function getServiceType(value: string): ServiceType {
    if (value === 'CLUSTER_IP' || value === 'NODE_PORT' || value === 'LOAD_BALANCER') return value;
    throw new Error('올바른 서비스 유형을 선택해주세요.');
}

export function getVolumeSourceType(value: string): VolumeSourceType {
    if (value === 'CONFIG_MAP' || value === 'SECRET' || value === 'EMPTY_DIR' || value === 'PERSISTENT_VOLUME_CLAIM')
        return value;
    throw new Error('올바른 볼륨 소스 유형을 선택해주세요.');
}

export function getLabelLocationType(value: string): LabelLocationType {
    if (value === 'DEPLOYMENT' || value === 'SELECTOR' || value === 'TEMPLATE' || value === 'SERVICE') {
        return value;
    }
    throw new Error('올바른 레이블 적용 위치를 선택해주세요.');
}
