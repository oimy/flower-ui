import LeafSvg from '@assets/leaf.svg?react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useCallback, useEffect, useRef, useState } from 'react';

const LEAF_COLORS = ['#CFEDE3', '#BFD6EF', '#9FBFE6', '#C8B7F0', '#D9B6C9', '#F2CBC2', '#EDE2C8', '#DDEAD2'];
const LEAF_ANGLE_OFFSET = -45;

export default function FlowerPartial({ scale, onToggle }: { scale: number; onToggle: (isOn: boolean) => void }) {
    const [isSpread, setIsSpread] = useState<boolean>(false);

    const flowerRef = useRef<HTMLButtonElement>(null);
    const spreadDistance = 100 * scale;
    const offsetX = 30;
    const offsetY = -100;

    const getGatherLeafGsapOption = useCallback(
        (index: number, options: object = {}) => ({
            scale: scale,
            rotation: index * 20 + 55,
            x: (index - 4) * offsetX * scale,
            y: offsetY,
            transformOrigin: '50% 50%',
            transformBox: 'border-box',
            filter: 'drop-shadow(0px 0px 0px rgba(57, 78, 64, 0))',
            color: 'rgba(0, 0, 0, ' + (index + 2) * 0.07 + ')',
            ...options,
        }),
        [offsetY, scale],
    );

    const getSpreadLeafGsapOption = useCallback(
        (index: number, options: object = {}) => {
            const angle = ((index * 45 + LEAF_ANGLE_OFFSET) * Math.PI) / 180;

            return {
                scale: scale * 0.5,
                rotation: index * 45,
                x: Math.cos(angle) * spreadDistance,
                y: Math.sin(angle) * spreadDistance + offsetY * 0.5,
                filter: 'drop-shadow(0px 12px 10px rgba(57, 78, 64, 0.1))',
                ease: 'back.out(1.45)',
                overwrite: true,
                color: LEAF_COLORS[index],
                ...options,
            };
        },
        [offsetY, scale, spreadDistance],
    );

    useGSAP(
        () => {
            const leaves = flowerRef.current?.querySelectorAll<SVGSVGElement>('.flower-leaf') ?? [];

            leaves.forEach((leaf, index) => {
                gsap.set(leaf, getGatherLeafGsapOption(index));
            });
        },
        { scope: flowerRef },
    );

    const spreadLeaves = useCallback(() => {
        const leaves = flowerRef.current?.querySelectorAll<SVGSVGElement>('.flower-leaf');
        if (!leaves) return;

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        leaves.forEach((leaf, index) => {
            gsap.to(
                leaf,
                getSpreadLeafGsapOption(index, {
                    duration: reducedMotion ? 0 : 0.9,
                    delay: reducedMotion ? 0 : index * 0.045,
                }),
            );
        });
    }, [getSpreadLeafGsapOption]);

    const gatherLeaves = useCallback(() => {
        const leaves = flowerRef.current?.querySelectorAll<SVGSVGElement>('.flower-leaf');
        if (!leaves) return;

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        leaves.forEach((leaf, index) => {
            gsap.to(
                leaf,
                getGatherLeafGsapOption(index, {
                    duration: reducedMotion ? 0 : 0.65,
                    delay: reducedMotion ? 0 : (LEAF_COLORS.length - index) * 0.025,
                    ease: 'power3.inOut',
                    overwrite: true,
                }),
            );
        });
    }, [getGatherLeafGsapOption]);

    useEffect(() => {
        if (!isSpread) {
            gatherLeaves();
            onToggle(false);
        } else {
            spreadLeaves();
            onToggle(true);
        }
    }, [gatherLeaves, isSpread, onToggle, spreadLeaves]);

    return (
        <button
            type="button"
            ref={flowerRef}
            className="flower-toggle absolute left-1/2 top-[48%] z-30 h-97.5 w-97.5 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full outline-none focus-visible:ring-4 focus-visible:ring-[#8da47e]/60"
            aria-expanded={isSpread}
            aria-label={isSpread ? '꽃을 접고 메뉴 닫기' : '꽃을 펼치고 메뉴 열기'}
            onClick={() => setIsSpread((prev) => !prev)}
        >
            {LEAF_COLORS.map((color, index) => (
                <LeafSvg
                    key={color}
                    className="flower-leaf absolute inset-0 h-full w-full"
                    aria-hidden="true"
                    data-leaf-index={index}
                />
            ))}
        </button>
    );
}
