import { useState, type SubmitEvent } from 'react';

interface JobFailFormProps {
    isSubmitting: boolean;
    onSubmit: (reason: string) => void;
}

export default function JobFailForm({ isSubmitting, onSubmit }: JobFailFormProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [reason, setReason] = useState('');

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        onSubmit(reason.trim());
    };

    const handleCancel = () => {
        setIsOpen(false);
        setReason('');
    };

    if (!isOpen) {
        return (
            <div className="mt-4 border-t border-[#edf0e9] pt-4 text-right">
                <button
                    type="button"
                    onClick={() => setIsOpen(true)}
                    disabled={isSubmitting}
                    className="rounded-full bg-[#fbefec] px-3 py-2 text-xs font-semibold text-[#8c5e57] transition hover:bg-[#f7e3df] disabled:opacity-50"
                >
                    실패 처리
                </button>
            </div>
        );
    }

    return (
        <form className="mt-4 flex flex-col gap-2 border-t border-[#edf0e9] pt-4" onSubmit={handleSubmit}>
            <label className="text-xs font-medium text-[#52604d]">
                실패 사유
                <input
                    className="mt-1.5 w-full rounded-xl border border-[#dfe7da] bg-[#fbfcf9] px-3 py-2 text-sm text-[#374234] outline-none focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    disabled={isSubmitting}
                    autoFocus
                    required
                />
            </label>
            <div className="flex justify-end gap-2">
                <button
                    type="button"
                    onClick={handleCancel}
                    disabled={isSubmitting}
                    className="rounded-full px-3 py-2 text-xs font-semibold text-[#636b5f] transition hover:bg-[#f1f4ee] disabled:opacity-50"
                >
                    취소
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting || !reason.trim()}
                    className="rounded-full bg-[#955f57] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#824f48] disabled:opacity-50"
                >
                    {isSubmitting ? '처리 중...' : '실패 처리'}
                </button>
            </div>
        </form>
    );
}
