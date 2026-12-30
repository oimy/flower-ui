import PageHeader from '@components/page-header';
import clsx from 'clsx';
import { useState } from 'react';
import SiteBriefPartial from './partials/site-brief.partial';

const TEMPLATE_TABS = [{ id: 'site-brief', label: '사이트 정보', Content: SiteBriefPartial }];

export default function TemplatePage() {
    const [selectedTabId, setSelectedTabId] = useState(TEMPLATE_TABS[0].id);

    return (
        <div className="min-h-full bg-[#f7f9f5] text-[#354132]">
            <PageHeader title="템플릿" />

            <main className="mx-auto max-w-295 px-5 py-8 sm:px-8 sm:py-12">
                <h1 className="text-3xl font-bold tracking-[-1.2px] text-[#354132] sm:text-4xl">템플릿 온실</h1>

                <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="템플릿 탭">
                    {TEMPLATE_TABS.map(({ id, label }) => (
                        <button
                            key={id}
                            type="button"
                            aria-pressed={id === selectedTabId}
                            onClick={() => setSelectedTabId(id)}
                            className={clsx(
                                'min-h-11 rounded-full px-5 text-sm font-semibold transition',
                                id === selectedTabId
                                    ? 'bg-linear-to-r from-[#dcebd0] to-[#f4ecc9] text-[#3f4f39]'
                                    : 'text-[#52604d] hover:bg-[#edf3e8]',
                            )}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                {/* 다른 탭을 보고 와도 입력한 내용이 남도록 숨기기만 한다 */}
                {TEMPLATE_TABS.map(({ id, Content }) => (
                    <div key={id} hidden={id !== selectedTabId} className="mt-6">
                        <Content />
                    </div>
                ))}
            </main>
        </div>
    );
}
