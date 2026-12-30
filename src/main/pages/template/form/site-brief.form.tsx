import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { Controller, useFieldArray, type UseFormReturn } from 'react-hook-form';
import TextListField from '../components/text-list-field.component';
import { createSiteId, type SiteBrief } from '../site-brief.util';

const LIST_FIELDS = [
    { name: 'keywords', label: '키워드', placeholder: '미용실' },
    { name: 'customers', label: '고객', placeholder: '예약을 더 편하게 하고 싶은 기존 고객' },
    { name: 'colors', label: '색상', placeholder: 'palette' },
    { name: 'preferences', label: '선호', placeholder: 'butterfly' },
] as const;

export default function SiteBriefForm({ form }: { form: UseFormReturn<SiteBrief> }) {
    const { control, register, setValue } = form;
    const { fields: references, append, remove } = useFieldArray({ control, name: 'references' });

    return (
        <form
            className="min-w-0 space-y-6 rounded-[28px] bg-white px-5 py-6 shadow-[0_8px_30px_rgba(58,74,52,0.045)] sm:px-7"
            onSubmit={(event) => event.preventDefault()}
        >
            <div className="grid gap-5 sm:grid-cols-2">
                <label className="text-sm font-medium text-[#52604d]">
                    사이트 이름
                    <input
                        {...register('name')}
                        placeholder="마을 헤어"
                        className="mt-2 h-12 w-full rounded-xl border border-[#dfe7da] bg-white px-3.5 text-sm text-[#374234] outline-none transition placeholder:text-[#6f776b] focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                    />
                </label>
                <label className="text-sm font-medium text-[#52604d]">
                    경로
                    <input
                        {...register('path')}
                        placeholder="/hair"
                        className="mt-2 h-12 w-full rounded-xl border border-[#dfe7da] bg-white px-3.5 text-sm text-[#374234] outline-none transition placeholder:text-[#6f776b] focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                    />
                </label>
            </div>

            <div>
                <label htmlFor="site-id" className="text-sm font-medium text-[#52604d]">
                    사이트 ID
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                    <input
                        {...register('id')}
                        id="site-id"
                        className="h-12 min-w-40 flex-1 rounded-xl border border-[#dfe7da] bg-white px-3.5 font-mono text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                    />
                    <button
                        type="button"
                        onClick={() => setValue('id', createSiteId())}
                        aria-label="사이트 ID 새로 생성"
                        className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl border border-[#dfe7da] bg-white px-3 text-xs font-semibold text-[#5f6e59] transition hover:bg-[#f1f4ee]"
                    >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        새로 생성
                    </button>
                </div>
            </div>

            {LIST_FIELDS.map(({ name, label, placeholder }) => (
                <Controller
                    key={name}
                    control={control}
                    name={name}
                    render={({ field: { value, onChange } }) => (
                        <TextListField label={label} placeholder={placeholder} texts={value} onChange={onChange} />
                    )}
                />
            ))}

            <fieldset className="min-w-0">
                <legend className="text-sm font-medium text-[#52604d]">참고 자료</legend>
                <p className="mt-1 text-xs leading-5 text-[#636a60]">주소를 적은 자료만 YAML에 들어갑니다.</p>
                <ul className="mt-2 space-y-3">
                    {references.map(({ id }, index) => (
                        <li key={id} className="flex flex-wrap items-center gap-2">
                            <input
                                {...register(`references.${index}.label`)}
                                aria-label={`참고 자료 ${index + 1} 이름`}
                                placeholder="이름"
                                className="h-12 w-24 rounded-xl border border-[#dfe7da] bg-white px-3.5 text-sm text-[#374234] outline-none transition placeholder:text-[#6f776b] focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                            />
                            <input
                                {...register(`references.${index}.url`)}
                                aria-label={`참고 자료 ${index + 1} 주소`}
                                placeholder="https:// 또는 file://"
                                className="h-12 min-w-0 flex-1 rounded-xl border border-[#dfe7da] bg-white px-3.5 text-sm text-[#374234] outline-none transition placeholder:text-[#6f776b] focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                            />
                            <button
                                type="button"
                                onClick={() => remove(index)}
                                aria-label={`참고 자료 ${index + 1} 삭제`}
                                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#87443a] transition hover:bg-[#f8e9e5]"
                            >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </li>
                    ))}
                </ul>
                <button
                    type="button"
                    onClick={() => append({ label: '', url: '' })}
                    className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#edf3e8] px-4 text-sm font-semibold text-[#52604d] transition hover:bg-[#e0ebd8]"
                >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    참고 자료 추가
                </button>
            </fieldset>
        </form>
    );
}
