import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
    isOpen: boolean;
    label: string;
    onClose: () => void;
    children: ReactNode;
}

export default function Modal({ isOpen, label, onClose, children }: ModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!isOpen || !dialog) return;

        // showModal이 포커스 가두기, Esc 닫기, 배경 비활성화를 처리한다
        dialog.showModal();
        document.body.style.overflow = 'hidden';
        return () => {
            dialog.close();
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    if (!isOpen) return null;

    return createPortal(
        <dialog
            ref={dialogRef}
            aria-label={label}
            className="m-auto max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl bg-white shadow-xl/20 backdrop:bg-black/50"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div className="p-6 sm:p-8">{children}</div>
        </dialog>,
        document.body,
    );
}
