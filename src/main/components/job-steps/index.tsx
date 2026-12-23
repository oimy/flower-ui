import { Check, RotateCw, X, type LucideIcon } from 'lucide-react';

export type JobStepState = 'waiting' | 'active' | 'retrying' | 'done' | 'failed';

export interface JobStep {
    label: string;
    icon: LucideIcon;
    state: JobStepState;
}

interface JobStepsProps {
    title: string;
    steps: [JobStep, JobStep, JobStep];
}

const STEP_STATE_LABELS: Record<JobStepState, string> = {
    waiting: '대기',
    active: '진행 중',
    retrying: '재시도 중',
    done: '완료',
    failed: '실패',
};

const STEP_STATE_CLASSES: Record<JobStepState, string> = {
    waiting: 'bg-[#eef1ea] text-[#636c61]',
    active: 'bg-[#dcebf3] text-[#35566b]',
    retrying: 'bg-[#f6ebc4] text-[#6b5413]',
    done: 'bg-[#cfe3c4] text-[#3f5f35]',
    failed: 'bg-[#f7dcd6] text-[#87443a]',
};

const STEP_STATE_ICONS: Partial<Record<JobStepState, LucideIcon>> = { retrying: RotateCw, done: Check, failed: X };

function getVineScaleClass([, secondStep, thirdStep]: JobStepsProps['steps']): string {
    if (thirdStep.state !== 'waiting') return 'scale-x-100';
    return secondStep.state === 'waiting' ? 'scale-x-0' : 'scale-x-50';
}

export default function JobSteps({ title, steps }: JobStepsProps) {
    return (
        <div className="relative mt-7">
            <div
                className="absolute top-5 right-[16.67%] left-[16.67%] h-1 -translate-y-1/2 rounded-full bg-[#eef1ea]"
                aria-hidden="true"
            >
                <div
                    className={`h-full origin-left rounded-full bg-linear-to-r from-[#a9c79a] to-[#8fb37f] transition-transform duration-1000 ease-out motion-reduce:transition-none ${getVineScaleClass(steps)}`}
                />
            </div>
            <ol className="relative grid grid-cols-3" aria-label={title}>
                {steps.map(({ label, icon, state }) => {
                    const StateIcon = STEP_STATE_ICONS[state] ?? icon;
                    return (
                        <li key={label} className="flex flex-col items-center text-center">
                            <span className="relative grid h-10 w-10 place-items-center">
                                {state === 'active' && (
                                    <span
                                        className="absolute inset-0 animate-ping rounded-full bg-[#b9d7e6] opacity-60 [animation-duration:1.8s] motion-reduce:hidden"
                                        aria-hidden="true"
                                    />
                                )}
                                <span
                                    className={`relative grid h-10 w-10 place-items-center rounded-full transition-colors duration-700 ${STEP_STATE_CLASSES[state]}`}
                                >
                                    <StateIcon className="h-4 w-4" aria-hidden="true" />
                                </span>
                            </span>
                            <span className="mt-2 text-sm font-semibold text-[#4a5645]">{label}</span>
                            <span className="text-xs text-[#636a5f]">{STEP_STATE_LABELS[state]}</span>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}
