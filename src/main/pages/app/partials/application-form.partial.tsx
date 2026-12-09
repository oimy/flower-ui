import type { ApplicationCreate } from '@apis/app/application.model';
import Tooltip from '@components/tooltip';
import clsx from 'clsx';
import type { SubmitEvent } from 'react';

interface ApplicationFormPartialProps {
    isSubmitting: boolean;
    onCancel: () => void;
    onSubmit: (application: ApplicationCreate) => Promise<void>;
}

function readLines(value: FormDataEntryValue | null): string[] {
    return typeof value === 'string'
        ? value
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean)
        : [];
}

const INPUT_STYLE = clsx(
    'w-full px-3.5 py-3 mt-2 outline-none transition',
    'rounded-xl border border-[#dfe7da] bg-white text-sm text-[#374234]',
    'focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]',
);

export default function ApplicationFormPartial({ isSubmitting, onCancel, onSubmit }: ApplicationFormPartialProps) {
    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        const application: ApplicationCreate = {
            name: String(formData.get('name')).trim(),
            namespace: String(formData.get('namespace')).trim(),
            comment: String(formData.get('comment')).trim(),
            version: String(formData.get('version')).trim(),
            replicaCount: Number(formData.get('replicaCount')),
            entrypoints: readLines(formData.get('entrypoints')),
            args: readLines(formData.get('args')),
            internalPort: Number(formData.get('internalPort')),
            externalPort: Number(formData.get('externalPort')),
            projectName: String(formData.get('projectName')).trim(),
            projectOwner: String(formData.get('projectOwner')).trim(),
            projectBranch: String(formData.get('projectBranch')).trim(),
            dockerfilePath: String(formData.get('dockerfilePath')).trim(),
        };

        void onSubmit(application);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[#8b9784]">기본 정보</p>
            <div className="grid gap-4 sm:grid-cols-3">
                <label className="space-y-1.5 text-sm font-medium text-[#52604d]">
                    <Tooltip content="대쉬(-)로 구분하며, '이름-역할'로 만들어야 합니다">애플리케이션 이름</Tooltip>
                    <input name="name" required maxLength={100} placeholder="flower-app" className={INPUT_STYLE} />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-[#52604d]">
                    <Tooltip content="기존에 존재해야 합니다">네임스페이스</Tooltip>
                    <input name="namespace" required defaultValue="flower" maxLength={100} className={INPUT_STYLE} />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-[#52604d]">
                    버전
                    <input name="version" required defaultValue="1.0.0" maxLength={100} className={INPUT_STYLE} />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-[#52604d]">
                    복제본 수
                    <input
                        name="replicaCount"
                        type="number"
                        min={1}
                        step={1}
                        required
                        defaultValue={1}
                        className={INPUT_STYLE}
                    />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-[#52604d]">
                    내부 포트
                    <input
                        name="internalPort"
                        type="number"
                        min={1}
                        max={65535}
                        step={1}
                        required
                        defaultValue={8080}
                        className={INPUT_STYLE}
                    />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-[#52604d]">
                    외부 포트
                    <input
                        name="externalPort"
                        type="number"
                        min={1}
                        max={65535}
                        step={1}
                        required
                        defaultValue={80}
                        className={INPUT_STYLE}
                    />
                </label>
            </div>

            <div className="h-px bg-[#edf0e9]" />
            <div>
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[#8b9784]">형상 관리</p>
                <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-1.5 text-sm font-medium text-[#52604d]">
                        <Tooltip content="'git@github.com:{프로젝트 이름}/{프로젝트 소유자}.git' 처럼 읽습니다.">
                            프로젝트 이름
                        </Tooltip>
                        <input
                            name="projectName"
                            required
                            maxLength={200}
                            placeholder="flower-app"
                            className={INPUT_STYLE}
                        />
                    </label>
                    <label className="space-y-1.5 text-sm font-medium text-[#52604d]">
                        프로젝트 소유자
                        <input
                            name="projectOwner"
                            required
                            maxLength={200}
                            defaultValue={'oimy'}
                            className={INPUT_STYLE}
                        />
                    </label>
                    <label className="space-y-1.5 text-sm font-medium text-[#52604d]">
                        브랜치
                        <input
                            name="projectBranch"
                            required
                            maxLength={200}
                            defaultValue="main"
                            className={INPUT_STYLE}
                        />
                    </label>
                    <label className="space-y-1.5 text-sm font-medium text-[#52604d]">
                        Dockerfile 경로
                        <input
                            name="dockerfilePath"
                            required
                            maxLength={500}
                            defaultValue="./Dockerfile"
                            className={INPUT_STYLE}
                        />
                    </label>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-[#52604d]">
                    시작 명령어 <span className="font-normal text-[#9aa294]">(줄마다 하나씩)</span>
                    <textarea
                        name="entrypoints"
                        rows={3}
                        placeholder="/bin/sh"
                        className="w-full resize-y rounded-xl border border-[#dfe7da] bg-white px-3.5 py-3 font-mono text-xs text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                    />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-[#52604d]">
                    인자 <span className="font-normal text-[#9aa294]">(줄마다 하나씩)</span>
                    <textarea
                        name="args"
                        rows={3}
                        placeholder="-c&#10;npm start"
                        className="w-full resize-y rounded-xl border border-[#dfe7da] bg-white px-3.5 py-3 font-mono text-xs text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                    />
                </label>
            </div>

            <label className="block space-y-1.5 text-sm font-medium text-[#52604d]">
                설명 <span className="font-normal text-[#9aa294]">(선택)</span>
                <textarea
                    name="comment"
                    rows={2}
                    maxLength={500}
                    placeholder="애플리케이션에 대한 설명 ..."
                    className="w-full resize-y rounded-xl border border-[#dfe7da] bg-white px-3.5 py-3 text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                />
            </label>

            <div className="flex flex-col-reverse justify-end gap-2 border-t border-[#edf0e9] pt-5 sm:flex-row">
                <button
                    type="button"
                    onClick={onCancel}
                    className="rounded-full px-5 py-3 text-sm font-semibold text-[#788174] transition hover:bg-[#f1f4ee]"
                >
                    취소
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded-full bg-[#6f8a61] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#5e7852] disabled:cursor-wait disabled:opacity-60"
                >
                    {isSubmitting ? '정원을 준비하는 중…' : '애플리케이션 만들기'}
                </button>
            </div>
        </form>
    );
}
