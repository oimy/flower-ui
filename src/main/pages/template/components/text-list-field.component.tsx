import { Minus, Plus } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useId, useRef, useState, type KeyboardEvent } from 'react';

interface TextListFieldProps {
    label: string;
    placeholder: string;
    texts: string[];
    onChange: (texts: string[]) => void;
}

/** 한 줄씩 입력해 목록에 더하는 입력 칸. 같은 내용은 한 번만 넣을 수 있다. */
export default function TextListField({ label, placeholder, texts, onChange }: TextListFieldProps) {
    const inputId = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const shouldReduceMotion = useReducedMotion();
    const [draft, setDraft] = useState('');
    const newText = draft.trim();
    const isDuplicate = texts.includes(newText);

    const handleAdd = () => {
        inputRef.current?.focus();
        if (!newText || isDuplicate) return;
        onChange([...texts, newText]);
        setDraft('');
    };

    const handleRemove = (removedText: string) => {
        onChange(texts.filter((text) => text !== removedText));
        // 누른 버튼이 사라지므로 키보드 포커스를 입력 칸으로 옮긴다
        inputRef.current?.focus();
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        // 한글 조합을 끝내는 Enter에는 추가하지 않는다. Safari는 isComposing 대신 keyCode 229로 알린다
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        handleAdd();
    };

    return (
        <div>
            <label htmlFor={inputId} className="text-sm font-medium text-[#52604d]">
                {label}
            </label>
            <div className="mt-2 flex items-center gap-2">
                <input
                    ref={inputRef}
                    id={inputId}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    autoComplete="off"
                    enterKeyHint="done"
                    aria-describedby={`${inputId}-message`}
                    className="h-12 min-w-0 flex-1 rounded-xl border border-[#dfe7da] bg-white px-3.5 text-sm text-[#374234] outline-none transition placeholder:text-[#6f776b] focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                />
                <button
                    type="button"
                    onClick={handleAdd}
                    aria-label={`${label} 추가`}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#edf3e8] text-[#52604d] transition hover:bg-[#e0ebd8] active:scale-90 motion-reduce:transition-none"
                >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
            </div>
            <p id={`${inputId}-message`} role="status" className="text-xs leading-5 text-[#87443a]">
                {isDuplicate && '이미 추가한 내용입니다.'}
            </p>
            <ul aria-label={`${label} 목록`}>
                <AnimatePresence initial={false} mode="popLayout">
                    {texts.map((text) => (
                        <motion.li
                            key={text}
                            layout={shouldReduceMotion ? false : 'position'}
                            initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, transition: { duration: shouldReduceMotion ? 0 : 0.15 } }}
                            className="mt-2 flex items-center gap-2"
                        >
                            <span className="min-w-0 flex-1 rounded-xl bg-[#f4f8f1] px-3.5 py-2.5 text-sm leading-6 wrap-anywhere text-[#374234]">
                                {text}
                            </span>
                            <button
                                type="button"
                                onClick={() => handleRemove(text)}
                                aria-label={`${label} '${text}' 제거`}
                                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#87443a] transition hover:bg-[#f8e9e5] active:scale-90 motion-reduce:transition-none"
                            >
                                <Minus className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </motion.li>
                    ))}
                </AnimatePresence>
            </ul>
        </div>
    );
}
