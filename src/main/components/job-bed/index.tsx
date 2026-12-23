import { type LucideIcon } from 'lucide-react';
import { AnimatePresence, domMax, LazyMotion, m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

interface JobPlantLabel {
    applicationName: string;
    /** 스크린 리더가 상태 앞에 읽는 이름. 예: "rose-api 1.4.2 빌드" */
    accessibleName: string;
    status: { label: string; icon: LucideIcon; className: string };
}

interface JobBedProps<Job> {
    title: string;
    ground: keyof typeof GROUND_CLASSES;
    jobs: Job[];
    selectedJobSrl: number;
    getLabel: (job: Job) => JobPlantLabel;
    renderPlant: (job: Job, isSelected: boolean) => ReactNode;
    onSelect: (jobSrl: number) => void;
}

const GROUND_CLASSES = {
    soil: { sky: 'from-[#dfeef4] via-[#eef5ea] to-[#f4f3df]', ground: 'from-[#e3d2b4] to-[#efe3cc]' },
    meadow: { sky: 'from-[#e4ecf8] via-[#f8ecf1] to-[#fdf5dc]', ground: 'from-[#cfe2b8] to-[#e2eecf]' },
};

export default function JobBed<Job extends { srl: number }>({
    title,
    ground,
    jobs,
    selectedJobSrl,
    getLabel,
    renderPlant,
    onSelect,
}: JobBedProps<Job>) {
    const shouldReduceMotion = useReducedMotion();
    const transition = shouldReduceMotion ? { duration: 0 } : { type: 'spring' as const, stiffness: 260, damping: 26 };

    return (
        <LazyMotion features={domMax}>
            <div className={`relative overflow-hidden rounded-[28px] bg-linear-to-b ${GROUND_CLASSES[ground].sky}`}>
                <div
                    className={`absolute inset-x-0 bottom-0 h-20 bg-linear-to-b ${GROUND_CLASSES[ground].ground}`}
                    aria-hidden="true"
                />
                <ul className="relative flex px-1.5 pt-6 sm:px-5" aria-label={title}>
                    <AnimatePresence initial={false} mode="popLayout">
                        {jobs.map((job) => {
                            const { applicationName, accessibleName, status } = getLabel(job);
                            const StatusIcon = status.icon;
                            const isSelected = job.srl === selectedJobSrl;
                            return (
                                <m.li
                                    key={job.srl}
                                    layout={!shouldReduceMotion}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={transition}
                                    className="min-w-0 max-w-64 flex-1"
                                >
                                    <m.button
                                        type="button"
                                        onClick={() => onSelect(job.srl)}
                                        whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
                                        aria-pressed={isSelected}
                                        aria-label={`${accessibleName}, ${status.label}`}
                                        className="relative block w-full origin-bottom cursor-pointer rounded-t-3xl outline-none focus-visible:ring-3 focus-visible:ring-[#5f7952] focus-visible:ring-inset"
                                    >
                                        {isSelected && (
                                            <m.span
                                                layoutId="selected-job-plant"
                                                transition={transition}
                                                className="absolute inset-0 rounded-t-3xl bg-linear-to-b from-white/75 to-white/25"
                                            />
                                        )}
                                        <span className="relative flex justify-center">
                                            {renderPlant(job, isSelected)}
                                        </span>
                                        <span className="relative flex h-17 flex-col items-center justify-center gap-1 px-1">
                                            <span className="w-full truncate text-center text-xs font-bold text-[#453c2d] sm:text-sm">
                                                {applicationName}
                                            </span>
                                            <span
                                                className={`flex items-center gap-1 text-xs font-semibold whitespace-nowrap ${status.className}`}
                                            >
                                                <StatusIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                                                {status.label}
                                                <span className="hidden font-normal text-[#5f5646] sm:inline">
                                                    #{job.srl}
                                                </span>
                                            </span>
                                        </span>
                                    </m.button>
                                </m.li>
                            );
                        })}
                    </AnimatePresence>
                </ul>
            </div>
        </LazyMotion>
    );
}
