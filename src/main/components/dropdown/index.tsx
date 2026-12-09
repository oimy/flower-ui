import DropdownAfterSvg from '@assets/icon/dropdown-after.svg?react';
import clsx from 'clsx';
import { useState } from 'react';

const sizeClasses = {
    medium: {
        options: 'top-[50px] border border-[#ddd] shadow-[0_3px_12px_#00000010]',
        option: 'px-[15px] py-[10px] text-base',
        icon: 'mr-4 w-4',
        expansion: 'pl-[25px] pr-[calc(25px+16px)]',
    },
    large: {
        options: 'top-[70px] border border-[#ddd] shadow-[0_4px_15px_#00000010]',
        option: 'px-[18px] py-4 text-xl',
        icon: 'mr-5 w-5',
        expansion: 'pl-[60px] pr-[calc(60px+20px)]',
    },
    exlarge: {
        options: 'top-[70px] border border-[#ddd] shadow-[0_4px_15px_#00000010]',
        option: 'px-[18px] py-4 text-xl',
        icon: 'mr-5 w-5',
        expansion: 'pl-[60px] pr-[calc(60px+20px)]',
    },
} as const;

export interface SelectOption<K> {
    value: K;
    label: string;
}

export default function Dropdown<K extends string | number>({
    options,
    value,
    onSelect,
    size,
    placeholder = '-',
    className,
}: {
    options: SelectOption<K>[];
    value?: K;
    onSelect: (key?: K) => void;
    size: 'exlarge' | 'large' | 'medium';
    placeholder?: string;
    className?: string;
}) {
    const [isOpen, setIsOpen] = useState<boolean>(false);
    const currentOption = options.find((option) => option.value === value);

    return (
        <div className={clsx('inline-grid relative h-fit', className)}>
            <div className={'invisible h-0 pointer-events-none'} aria-hidden={'true'}>
                {options.map((option, index) => (
                    <div key={index} className={clsx('flex flex-row', sizeClasses[size].expansion)}>
                        <span>{option.label}</span>
                    </div>
                ))}
            </div>
            <div
                className={clsx(
                    'flex flex-row items-center justify-between cursor-pointer rounded-xl hover:bg-gray-100',
                )}
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className={sizeClasses[size].option}>
                    {currentOption ? currentOption.label : placeholder}
                </span>
                <DropdownAfterSvg
                    className={clsx(
                        isOpen ? 'rotate-180' : 'rotate-0',
                        'transition-transform duration-200',
                        sizeClasses[size].icon,
                    )}
                />
            </div>
            <div
                className={clsx(
                    'w-full absolute bg-white z-10 rounded-xl',
                    sizeClasses[size].options,
                    isOpen ? 'visible opacity-100' : 'invisible opacity-0',
                    'transition-opacity duration-300',
                )}
            >
                <ul className={'option w-full rounded-xl'}>
                    <li
                        className={clsx(
                            'w-full rounded-xl hover:bg-gray-100 cursor-pointer',
                            sizeClasses[size].option,
                        )}
                        key={''}
                        onClick={() => {
                            onSelect(undefined);
                            setIsOpen(false);
                        }}
                    >
                        -
                    </li>
                    {options.map((option) => (
                        <li
                            className={clsx(
                                'w-full rounded-xl hover:bg-gray-100 cursor-pointer',
                                sizeClasses[size].option,
                            )}
                            key={String(option.value)}
                            onClick={() => {
                                onSelect(option.value);
                                setIsOpen(false);
                            }}
                        >
                            {option.label}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
