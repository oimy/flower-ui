import type { Application } from '@apis/app/application.model';
import type { BuildJobSave } from '@apis/app/build.model';
import { Plus, RefreshCw } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';

interface BuildFormProps {
    applications: Application[];
    isCreating: boolean;
    vaultUserName: string | undefined;
    onCreate: (buildJobSave: BuildJobSave, shouldAutoDeploy: boolean) => Promise<boolean>;
}

function createImageTag(): string {
    const now = new Date();
    const timestamp =
        `${now.getFullYear()}` +
        `${now.getMonth() + 1}`.padStart(2, '0') +
        `${now.getDate()}`.padStart(2, '0') +
        `${now.getHours()}`.padStart(2, '0') +
        `${now.getMinutes()}`.padStart(2, '0') +
        `${now.getSeconds()}`.padStart(2, '0');
    const randomOne = Math.floor(Math.random() * 32768);
    const randomTwo = Math.floor(Math.random() * 32768);
    const randomNumber = (randomOne * 32768 + randomTwo) % 100000000;
    return `${timestamp}${String(randomNumber).padStart(8, '0')}`;
}

export default function BuildForm({ applications, isCreating, vaultUserName, onCreate }: BuildFormProps) {
    const [chosenApplicationSrl, setChosenApplicationSrl] = useState<number | null>(null);
    const [imageTag, setImageTag] = useState(createImageTag);
    const [shouldAutoDeploy, setShouldAutoDeploy] = useState(false);
    const selectedApplicationSrl =
        applications.find(({ srl }) => srl === chosenApplicationSrl)?.srl ?? applications[0]?.srl ?? null;

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (selectedApplicationSrl === null) return;
        const isCreated = await onCreate(
            { applicationSrl: selectedApplicationSrl, imageTag: imageTag.trim() },
            shouldAutoDeploy,
        );
        if (isCreated) setImageTag(createImageTag());
    };

    return (
        <form
            className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] lg:items-end"
            onSubmit={(event) => void handleSubmit(event)}
        >
            <label className="text-sm font-medium text-[#52604d]">
                애플리케이션
                <select
                    className="mt-2 w-full rounded-xl border border-[#dfe7da] bg-white h-12 px-3.5 text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                    value={selectedApplicationSrl ?? ''}
                    onChange={(event) =>
                        setChosenApplicationSrl(event.target.value ? Number(event.target.value) : null)
                    }
                    disabled={applications.length === 0}
                    required
                >
                    {applications.length === 0 && <option value="">애플리케이션 없음</option>}
                    {applications.map((application) => (
                        <option key={application.srl} value={application.srl}>
                            {application.name}
                        </option>
                    ))}
                </select>
            </label>
            <label className="text-sm font-medium text-[#52604d]">
                이미지 태그
                <div className="mt-2 flex flex-wrap items-center gap-2">
                    <input
                        className="min-w-40 flex-1 rounded-xl border border-[#dfe7da] bg-white h-12 px-3.5 font-mono text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                        value={imageTag}
                        onChange={(event) => setImageTag(event.target.value)}
                        required
                    />
                    <button
                        type="button"
                        onClick={() => setImageTag(createImageTag())}
                        className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl border border-[#dfe7da] bg-white px-3 text-xs font-semibold text-[#5f6e59] transition hover:bg-[#f1f4ee]"
                        aria-label="이미지 태그 새로 생성"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        새로 생성
                    </button>
                </div>
            </label>
            <div className="lg:order-last lg:col-span-full">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-[#52604d]">
                    <input
                        type="checkbox"
                        className="h-5 w-5 shrink-0 accent-[#5f7952]"
                        checked={shouldAutoDeploy}
                        onChange={(event) => setShouldAutoDeploy(event.target.checked)}
                    />
                    빌드가 성공하면 자동으로 배포
                </label>
                {shouldAutoDeploy && (
                    <p className="text-sm leading-6 text-[#5a6155]">
                        배포가 시작될 때까지 이 탭을 열어 두세요. 다른 페이지로 이동해도 됩니다.{' '}
                        {vaultUserName
                            ? `Vault에 ${vaultUserName} 계정으로 로그인됨`
                            : 'Vault 로그인이 필요합니다. 빌드를 만들 때 로그인 창이 열립니다.'}
                    </p>
                )}
            </div>
            <button
                type="submit"
                disabled={isCreating || selectedApplicationSrl === null || !imageTag.trim()}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#5f7952] px-5 text-sm font-semibold text-white transition hover:bg-[#4f6744] disabled:cursor-wait disabled:opacity-60"
            >
                <Plus className="h-4 w-4" />
                {isCreating ? '생성 중...' : shouldAutoDeploy ? '빌드 후 배포' : '빌드 생성'}
            </button>
        </form>
    );
}
