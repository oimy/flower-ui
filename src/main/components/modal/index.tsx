import clsx from "clsx";
import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

const Modal = ({ isOpen, onClose, children }: { isOpen: boolean; onClose: () => void; children: ReactNode }) => {
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        }
        return () => {
            document.body.style.overflow = "unset";
        };
    }, [isOpen]);

    if (!isOpen) return null;

    return createPortal(
        <dialog className="w-full h-full fixed top-0 right-0 flex flex-center z-100 bg-black/50" onClick={onClose}>
            <div
                className={clsx("w-fit min-w-md h-fit px-10 py-7 flex flex-row", "bg-white shadow-xl/20 rounded-2xl")}
                onClick={(e) => e.stopPropagation()}
            >
                {children}
            </div>
        </dialog>,
        document.body,
    );
};

export default Modal;
