import { useEffect, type ReactNode } from 'react';

export default function Page({ title, children }: { title: string; children: ReactNode }) {
    useEffect(() => {
        document.title = title;
    }, [title]);

    return <div className="h-full w-full overflow-auto bg-[#fbfbfb]">{children}</div>;
}
