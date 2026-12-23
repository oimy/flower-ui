import type { BuildJob } from '@apis/app/build.model';
import { getApplicationName } from '@utils/job';
import { Flower2 } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';

interface DeployFormProps {
    completedBuildJobs: BuildJob[];
    applicationNamesBySrl: Map<number, string>;
    vaultUserName: string | undefined;
    progress: 'idle' | 'authenticating' | 'creating';
    onCreate: (buildJob: BuildJob) => void;
}

const SUBMIT_LABELS: Record<DeployFormProps['progress'], string> = {
    idle: '배포 생성',
    authenticating: 'Vault 인증 중...',
    creating: '생성 중...',
};

export default function DeployForm({
    completedBuildJobs,
    applicationNamesBySrl,
    vaultUserName,
    progress,
    onCreate,
}: DeployFormProps) {
    const [chosenBuildJobSrl, setChosenBuildJobSrl] = useState<number | null>(null);
    const selectedBuildJob = completedBuildJobs.find(({ srl }) => srl === chosenBuildJobSrl) ?? completedBuildJobs[0];
    const selectedApplicationName = selectedBuildJob && applicationNamesBySrl.get(selectedBuildJob.applicationSrl);

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (selectedBuildJob) onCreate(selectedBuildJob);
    };

    return (
        <form onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <label className="text-sm font-medium text-[#52604d]">
                    완료된 빌드
                    <select
                        className="mt-2 h-12 w-full rounded-xl border border-[#dfe7da] bg-white px-3.5 text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                        value={selectedBuildJob?.srl ?? ''}
                        onChange={(event) => setChosenBuildJobSrl(Number(event.target.value))}
                        disabled={completedBuildJobs.length === 0}
                        required
                    >
                        {completedBuildJobs.length === 0 && <option value="">완료된 빌드 없음</option>}
                        {completedBuildJobs.map(({ srl, applicationSrl, imageTag }) => (
                            <option key={srl} value={srl}>
                                {getApplicationName(applicationNamesBySrl, applicationSrl)} · {imageTag} · 빌드 #{srl}
                            </option>
                        ))}
                    </select>
                </label>
                <button
                    type="submit"
                    disabled={progress !== 'idle' || !selectedApplicationName}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#5f7952] px-5 text-sm font-semibold text-white transition hover:bg-[#4f6744] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <Flower2 className="h-4 w-4" aria-hidden="true" />
                    {SUBMIT_LABELS[progress]}
                </button>
            </div>
            <p className="mt-3 text-sm leading-6 text-[#5a6155]">
                {selectedApplicationName && (
                    <>
                        AppRole <span className="font-mono break-all">{selectedApplicationName}-app</span>
                        {' · '}
                    </>
                )}
                {vaultUserName
                    ? `Vault에 ${vaultUserName} 계정으로 로그인됨`
                    : 'Vault 로그인이 필요합니다. 배포를 만들 때 로그인 창이 열립니다.'}
            </p>
        </form>
    );
}
