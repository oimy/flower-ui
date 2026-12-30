import { useToast } from '@components/toast';
import { Copy } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import SiteBriefForm from '../form/site-brief.form';
import { createSiteBriefYaml, createSiteId, type SiteBrief } from '../site-brief.util';

export default function SiteBriefPartial() {
    const toast = useToast();
    const form = useForm<SiteBrief>({
        defaultValues: {
            name: '',
            id: createSiteId(),
            keywords: [],
            path: '',
            customers: [],
            references: [
                { label: '디자인', url: '' },
                { label: '로고', url: '' },
            ],
            colors: [],
            preferences: [],
        },
    });
    const yaml = useWatch({ control: form.control, compute: createSiteBriefYaml });

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(yaml);
        } catch {
            toast.error('복사하지 못했습니다. YAML을 직접 선택해 복사해 주세요.');
            return;
        }
        toast.success('YAML을 복사했습니다.');
    };

    return (
        <div className="grid items-start gap-6 lg:grid-cols-2">
            <SiteBriefForm form={form} />
            <section
                aria-labelledby="site-brief-yaml-title"
                className="min-w-0 rounded-[28px] bg-linear-to-b from-[#eaf3e2] via-[#f6f5e4] to-[#fdf0e6] p-4 sm:p-6 lg:sticky lg:top-6"
            >
                <div className="flex items-center justify-between gap-3">
                    <h2 id="site-brief-yaml-title" className="text-lg font-bold text-[#465342]">
                        YAML
                    </h2>
                    <button
                        type="button"
                        onClick={() => void handleCopy()}
                        className="inline-flex h-12 items-center gap-2 rounded-full bg-[#5f7952] px-5 text-sm font-semibold text-white transition hover:bg-[#4f6744] active:scale-95 motion-reduce:transition-none"
                    >
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        복사하기
                    </button>
                </div>
                <pre
                    tabIndex={0}
                    aria-label="YAML 미리보기"
                    className="mt-4 max-h-[70dvh] overflow-y-auto rounded-2xl bg-white p-4 text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-[#374234] sm:p-5"
                >
                    {yaml}
                </pre>
            </section>
        </div>
    );
}
