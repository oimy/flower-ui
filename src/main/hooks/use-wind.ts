import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useCallback, useRef, type RefObject } from 'react';

/** 줄기 끝이 바람에 옆으로 움직인 거리(SVG 단위). sway는 늘 살랑거리는 몫, bend는 바람을 받아 휜 몫이다. */
export interface WindShape {
    bend: number;
    sway: number;
}

interface WindOptions {
    plantRef: RefObject<SVGSVGElement | null>;
    shapeRef: RefObject<WindShape>;
    swayDurationSeconds: number;
    /** 화면을 그릴 때마다 호출한다. */
    draw: (elapsedSeconds: number) => void;
}

interface Wind {
    /** 움직임 축소 설정이 꺼져 있어 애니메이션을 실행해도 되는지 */
    canAnimateRef: RefObject<boolean>;
    /** 줄기를 한 번 툭 친다. */
    shakeStem: () => void;
}

const WIND_RADIUS_PX = 170;
const MAX_WIND_BEND = 34;
const MAX_SWAY = 3;
const MAX_FRAME_SECONDS = 1 / 30;

// 줄기는 감쇠하는 용수철처럼 움직인다. 단위는 SVG 단위와 초이다
const STEM_STIFFNESS = 52;
const STEM_DAMPING = 3.4;
const MAX_STEM_VELOCITY = 340;
const PUSH_PER_POINTER_PX = 3.6;
const SHAKE_VELOCITY = 200;

/**
 * 식물이 평소에는 살랑거리고, 포인터가 스치면 휘었다가 돌아오게 한다.
 * 포인터는 줄기의 속도에 힘을 더할 뿐이므로, 천천히 끌면 살며시 기울고 빠르게 스치면 크게 흔들린다.
 */
export default function useWind({ plantRef, shapeRef, swayDurationSeconds, draw }: WindOptions): Wind {
    const canAnimateRef = useRef(false);
    const stemVelocityRef = useRef(0);

    useGSAP(
        () => {
            const plant = plantRef.current;
            if (!plant) return;
            const shape = shapeRef.current;
            const motionPreference = gsap.matchMedia();

            motionPreference.add('(prefers-reduced-motion: no-preference)', () => {
                canAnimateRef.current = true;
                let displacement = 0;

                const moveStem = (timeSeconds: number, elapsedMs: number) => {
                    const elapsedSeconds = Math.min(elapsedMs / 1000, MAX_FRAME_SECONDS);
                    const acceleration = -STEM_STIFFNESS * displacement - STEM_DAMPING * stemVelocityRef.current;
                    stemVelocityRef.current += acceleration * elapsedSeconds;
                    displacement += stemVelocityRef.current * elapsedSeconds;
                    // 많이 휠수록 덜 휘게 해서, 한계에 닿아도 갑자기 멈추지 않는다
                    shape.bend = MAX_WIND_BEND * Math.tanh(displacement / MAX_WIND_BEND);
                    shape.sway = MAX_SWAY * Math.sin((timeSeconds * Math.PI) / swayDurationSeconds);
                    draw(elapsedSeconds);
                };

                const handlePointerMove = (event: PointerEvent) => {
                    if (!event.movementX) return;
                    const bounds = plant.getBoundingClientRect();
                    const distance = Math.hypot(
                        event.clientX - (bounds.left + bounds.width / 2),
                        event.clientY - (bounds.top + bounds.height / 2),
                    );
                    if (distance > WIND_RADIUS_PX) return;
                    const push = event.movementX * PUSH_PER_POINTER_PX * (1 - distance / WIND_RADIUS_PX);
                    stemVelocityRef.current = gsap.utils.clamp(
                        -MAX_STEM_VELOCITY,
                        MAX_STEM_VELOCITY,
                        stemVelocityRef.current + push,
                    );
                };

                gsap.ticker.add(moveStem);
                window.addEventListener('pointermove', handlePointerMove);
                return () => {
                    canAnimateRef.current = false;
                    gsap.ticker.remove(moveStem);
                    window.removeEventListener('pointermove', handlePointerMove);
                    gsap.killTweensOf(shape);
                    stemVelocityRef.current = 0;
                    Object.assign(shape, { bend: 0, sway: 0 });
                };
            });
        },
        { scope: plantRef },
    );

    const shakeStem = useCallback(() => {
        stemVelocityRef.current = SHAKE_VELOCITY;
    }, []);

    return { canAnimateRef, shakeStem };
}
