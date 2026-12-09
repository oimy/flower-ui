import AnglesRightSvg from "@assets/icon/angles-right.svg?react";
import { type ReactNode } from "react";

export default function Sidebar({
    title,
    onClose,
    children,
}: {
    title: string;
    onClose: () => void;
    children: ReactNode;
}) {
    return (
        <aside>
            <div className="w-full h-16 flex flex-row justify-start items-center p-5 gap-3">
                <button className="small h-fit" style={{ boxShadow: "none" }} onClick={onClose}>
                    <AnglesRightSvg />
                </button>
                <div className="h-full" style={{ borderRight: "0.5px solid #ccc" }}></div>
                <span className="text-gray-777">{title}</span>
            </div>
            <div className="px-10">{children}</div>
        </aside>
    );
}
