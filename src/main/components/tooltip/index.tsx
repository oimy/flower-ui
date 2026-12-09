import clsx from 'clsx';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface TooltipPosition {
    top: number;
    left: number;
}

interface TooltipProps {
    children: ReactNode;
    content: ReactNode;
    id?: string;
    className?: string;
}

export default function Tooltip({ children, content, id, className }: TooltipProps) {
    const generatedId = useId();
    const tooltipId = id ?? generatedId;
    const [isOpen, setIsOpen] = useState(false);
    const [position, setPosition] = useState<TooltipPosition | null>(null);
    const triggerRef = useRef<HTMLSpanElement | null>(null);
    const tooltipRef = useRef<HTMLSpanElement | null>(null);

    const updatePosition = useCallback(() => {
        if (triggerRef.current) {
            const triggerBounds = triggerRef.current.getBoundingClientRect();
            const left = triggerBounds.left + 5;
            const top = triggerBounds.bottom + 5;

            setPosition({ top, left });
        }
    }, []);

    const openTooltip = () => {
        setIsOpen(true);
        updatePosition();
    };

    const closeTooltip = () => {
        setIsOpen(false);
    };

    useLayoutEffect(() => {
        if (isOpen) updatePosition();
    }, [isOpen, updatePosition]);

    useEffect(() => {
        if (!isOpen) return;
        window.addEventListener('resize', updatePosition);
        window.addEventListener('scroll', updatePosition, true);
        return () => {
            window.removeEventListener('resize', updatePosition);
            window.removeEventListener('scroll', updatePosition, true);
        };
    }, [isOpen, updatePosition]);

    return (
        <>
            <span
                ref={triggerRef}
                className="inline-flex"
                aria-describedby={isOpen ? tooltipId : undefined}
                onMouseEnter={openTooltip}
                onMouseLeave={closeTooltip}
                onFocusCapture={openTooltip}
                onBlurCapture={closeTooltip}
            >
                {children}
            </span>
            {isOpen &&
                position &&
                createPortal(
                    <span
                        ref={tooltipRef}
                        className={clsx(
                            'pointer-events-none fixed z-100 w-max rounded-lg bg-[#26364d] px-3 py-2 text-xs leading-relaxed text-white shadow-lg',
                            className,
                        )}
                        id={tooltipId}
                        role="tooltip"
                        style={position}
                    >
                        {content}
                    </span>,
                    document.body,
                )}
        </>
    );
}
