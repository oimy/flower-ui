import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';

const MIN_FIREFLY_COUNT = 10;
const MAX_FIREFLY_COUNT = 20;
const MIN_COUNT_CHANGE_DELAY_MS = 5000;
const MAX_COUNT_CHANGE_DELAY_MS = 9000;
const MIN_GLOW_DURATION_SECONDS = 3;
const MAX_GLOW_DURATION_SECONDS = 6;
const MIN_LANDING_PAUSE_SECONDS = 0.7;
const MAX_LANDING_PAUSE_SECONDS = 1.6;
const MIN_FLIGHT_DURATION_SECONDS = 2.5;
const MAX_FLIGHT_DURATION_SECONDS = 5;

function randomBetween(minimum: number, maximum: number): number {
    return minimum + Math.random() * (maximum - minimum);
}

function randomInteger(minimum: number, maximum: number): number {
    return Math.floor(randomBetween(minimum, maximum + 1));
}

function Firefly({ isActive }: { isActive: boolean }) {
    const fireflyRef = useRef<HTMLSpanElement>(null);
    const [position] = useState(() => ({
        left: randomBetween(4, 96),
        top: randomBetween(8, 92),
    }));

    useGSAP(
        () => {
            const firefly = fireflyRef.current;
            if (!firefly) return;
            if (!isActive) {
                gsap.set(firefly, { autoAlpha: 0 });
                return;
            }

            const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            gsap.set(firefly, {
                autoAlpha: prefersReducedMotion ? 0.8 : 0,
                scale: prefersReducedMotion ? 1 : 0.55,
            });

            if (prefersReducedMotion) return;

            const flightCycle = gsap.timeline({
                repeat: -1,
                repeatRefresh: true,
                delay: randomBetween(0, 3),
            });

            flightCycle
                .to(firefly, {
                    autoAlpha: 1,
                    scale: 1.5,
                    duration: () => randomBetween(MIN_GLOW_DURATION_SECONDS, MAX_GLOW_DURATION_SECONDS),
                    ease: 'sine.out',
                })
                .to(firefly, {
                    autoAlpha: 0.0,
                    scale: 0.65,
                    duration: 0.55,
                    ease: 'power2.in',
                })
                .to(firefly, {
                    duration: () => randomBetween(MIN_LANDING_PAUSE_SECONDS, MAX_LANDING_PAUSE_SECONDS),
                })
                .to(firefly, {
                    left: () => `${randomBetween(4, 96)}%`,
                    top: () => `${randomBetween(8, 92)}%`,
                    autoAlpha: 0.45,
                    scale: 0.9,
                    duration: () => randomBetween(MIN_FLIGHT_DURATION_SECONDS, MAX_FLIGHT_DURATION_SECONDS),
                    ease: 'sine.inOut',
                });
        },
        { scope: fireflyRef, dependencies: [isActive], revertOnUpdate: true },
    );

    return (
        <span
            ref={fireflyRef}
            className="absolute left-0 top-0 h-2 w-2 rounded-full bg-[#fff4a8] shadow-[0_0_9px_3px_rgba(255,244,168,0.75),0_0_28px_9px_rgba(255,232,133,0.28)] mix-blend-screen"
            style={{ left: `${position.left}%`, top: `${position.top}%` }}
            aria-hidden="true"
        />
    );
}

export default function FirefliesPartial({ isActive }: { isActive: boolean }) {
    const [fireflyCount, setFireflyCount] = useState(() => randomInteger(MIN_FIREFLY_COUNT, MAX_FIREFLY_COUNT));
    const fireflyCountRef = useRef(fireflyCount);

    useEffect(() => {
        if (!isActive) return;

        let timeoutId: number;
        const changeFireflyCount = () => {
            let nextCount = randomInteger(MIN_FIREFLY_COUNT, MAX_FIREFLY_COUNT);
            if (nextCount === fireflyCountRef.current) {
                nextCount = nextCount === MAX_FIREFLY_COUNT ? MIN_FIREFLY_COUNT : nextCount + 1;
            }

            fireflyCountRef.current = nextCount;
            setFireflyCount(nextCount);
            timeoutId = window.setTimeout(
                changeFireflyCount,
                randomBetween(MIN_COUNT_CHANGE_DELAY_MS, MAX_COUNT_CHANGE_DELAY_MS),
            );
        };

        timeoutId = window.setTimeout(
            changeFireflyCount,
            randomBetween(MIN_COUNT_CHANGE_DELAY_MS, MAX_COUNT_CHANGE_DELAY_MS),
        );

        return () => window.clearTimeout(timeoutId);
    }, [isActive]);

    return (
        <div className="pointer-events-none absolute inset-0 z-[1] overflow-hidden" aria-hidden="true">
            {Array.from({ length: fireflyCount }, (_, index) => (
                <Firefly key={index} isActive={isActive} />
            ))}
        </div>
    );
}
