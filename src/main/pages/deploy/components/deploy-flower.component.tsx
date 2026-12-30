import type { DeployJob } from '@apis/app/deploy.model';
import { useGSAP } from '@gsap/react';
import useWind, { type WindShape } from '@hooks/use-wind';
import { getFlowerColors, WILTED_FLOWER_COLORS } from '@utils/flower-color';
import { isActiveJob } from '@utils/job';
import gsap from 'gsap';
import { useRef } from 'react';
import { getRetryMessage } from '../deploy-job.util';

interface DeployFlowerProps {
    deployJob: DeployJob;
    isSelected: boolean;
    isWatching: boolean;
    pollCount: number;
    shouldPlant: boolean;
}

/** wilt는 0(활짝 핌)~1(시듦), bloom은 꽃송이의 크기 배율이다. */
interface FlowerShape extends WindShape {
    wilt: number;
    bloom: number;
}

/** arrival은 0(화단 밖)~1(꽃에 도착), flee는 놀라서 달아난 거리(SVG 단위), wingPhase는 날갯짓한 횟수이다. */
interface VisitorFlight {
    arrival: number;
    fleeX: number;
    fleeY: number;
    velocityX: number;
    velocityY: number;
    wingPhase: number;
}

/** 꽃의 SVG 좌표로 나타낸 포인터. alarm은 1(방금 움직임)에서 0(가만히 있음)으로 줄어든다. */
interface NearbyPointer {
    x: number;
    y: number;
    alarm: number;
}

interface Visitor {
    id: string;
    kind: 'butterfly' | 'bee';
    scale: number;
    home: { x: number; y: number };
    roam: { x: number; y: number; speed: number };
    entry: { x: number; y: number };
    wingBeatsPerSecond: number;
    flightSeconds: number;
}

const STEM_X = 60;
const GROUND_Y = 150;
const STEM_HEIGHT = 82;
const VIEW_HEIGHT = 162;
const SCARE_RADIUS = 80;
const FLEE_DISTANCE = 115;
const FLEE_STIFFNESS = 40;
const FLEE_DAMPING = 10;
const TAKE_OFF_VELOCITY = 230;
const CALM_DOWN_PER_SECOND = 0.5;
const STARTLED_WING_BEATS_PER_SECOND = 5;
const RETRYING_WILT = 0.4;

const LEAVES = [
    { position: 0.32, side: -1 },
    { position: 0.56, side: 1 },
];
const OUTER_PETAL_ANGLES = [-157.5, -112.5, -67.5, -22.5, 22.5, 67.5, 112.5, 157.5];
const INNER_PETAL_ANGLES = [-150, -90, -30, 30, 90, 150];
const FALLEN_PETALS = [
    { x: 40, angle: -70 },
    { x: 98, angle: 65 },
    { x: 80, angle: 100 },
];
const POLLEN_XS = [-16, -9, -3, 4, 10, 17];

// home은 꽃 가운데를 기준으로 한 자리이다. 큰 나비는 꽃에 앉고, 작은 나비와 벌은 둘레를 맴돈다
const VISITORS: Visitor[] = [
    {
        id: 'large-butterfly',
        kind: 'butterfly',
        scale: 1,
        home: { x: 6, y: -15 },
        roam: { x: 1.5, y: 1, speed: 0.9 },
        entry: { x: -300, y: -50 },
        wingBeatsPerSecond: 0.6,
        flightSeconds: 3,
    },
    {
        id: 'small-butterfly',
        kind: 'butterfly',
        scale: 0.75,
        home: { x: -26, y: -27 },
        roam: { x: 8, y: 7, speed: 1.3 },
        entry: { x: 280, y: -70 },
        wingBeatsPerSecond: 3,
        flightSeconds: 3.8,
    },
    {
        id: 'bee',
        kind: 'bee',
        scale: 0.95,
        home: { x: 25, y: 9 },
        roam: { x: 7, y: 7, speed: 2.4 },
        entry: { x: 260, y: 30 },
        wingBeatsPerSecond: 11,
        flightSeconds: 2.4,
    },
];

function getTargetWilt(deployJob: DeployJob): number {
    if (deployJob.status === 'FAIL') return 1;
    return getRetryMessage(deployJob) ? RETRYING_WILT : 0;
}

function getStem({ wilt, bend, sway }: FlowerShape) {
    const lean = bend + sway;
    return {
        control: { x: STEM_X + lean * 0.12, y: GROUND_Y - STEM_HEIGHT * (0.6 + wilt * 0.6) },
        tip: { x: STEM_X + lean + 30 * wilt, y: GROUND_Y - STEM_HEIGHT * (1 - wilt * 0.4) },
    };
}

function drawFlower(flower: SVGSVGElement, shape: FlowerShape, flights: VisitorFlight[], timeSeconds: number) {
    const { control, tip } = getStem(shape);
    const { wilt } = shape;
    const setTransform = (part: string, transform: string) =>
        flower.querySelector(`[data-part="${part}"]`)?.setAttribute('transform', transform);

    flower
        .querySelector('[data-part="stem"]')
        ?.setAttribute('d', `M${STEM_X} ${GROUND_Y} Q${control.x} ${control.y} ${tip.x} ${tip.y}`);

    LEAVES.forEach(({ position, side }, index) => {
        const rest = 1 - position;
        const x = rest * rest * STEM_X + 2 * rest * position * control.x + position * position * tip.x;
        const y = rest * rest * GROUND_Y + 2 * rest * position * control.y + position * position * tip.y;
        const angle = side * wilt * 66 + (shape.bend + shape.sway) * 0.5;
        setTransform(`leaf-${index}`, `translate(${x} ${y}) rotate(${angle}) scale(${side} 1)`);
    });

    // 시들수록 꽃송이가 줄기 끝 방향으로 숙고, 꽃잎이 그쪽으로 오므라든다
    const tipAngle = (Math.atan2(tip.y - control.y, tip.x - control.x) * 180) / Math.PI + 90;
    const headScale = shape.bloom * (1 - wilt * 0.12);
    setTransform(
        'head',
        `translate(${tip.x} ${tip.y}) rotate(${tipAngle * (0.6 + wilt * 0.4)}) scale(${headScale * (1 - wilt * 0.15)} ${headScale})`,
    );
    const petalSpread = 1 - wilt * 0.68;
    OUTER_PETAL_ANGLES.forEach((angle, index) =>
        setTransform(`outer-petal-${index}`, `rotate(${angle * petalSpread})`),
    );
    INNER_PETAL_ANGLES.forEach((angle, index) =>
        setTransform(`inner-petal-${index}`, `rotate(${angle * petalSpread})`),
    );

    FALLEN_PETALS.forEach(({ x, angle }, index) => {
        const fall = gsap.utils.clamp(0, 1, (wilt - 0.5 - index * 0.08) / 0.34);
        const petalX = gsap.utils.interpolate(tip.x, x, fall) + Math.sin(fall * Math.PI * 2) * 8;
        const petalY = gsap.utils.interpolate(tip.y, GROUND_Y - 1, fall);
        setTransform(
            `fallen-petal-${index}`,
            `translate(${petalX} ${petalY}) rotate(${angle * fall}) scale(${fall > 0 ? 1 : 0})`,
        );
    });

    VISITORS.forEach(({ id, scale, home, roam, entry }, index) => {
        const { arrival, fleeX, fleeY, wingPhase } = flights[index];
        const distance = 1 - arrival;
        const phase = timeSeconds * roam.speed + index * 2;
        const flutter = Math.sin(timeSeconds * 6 + index) * 12 * Math.min(1, distance * 3);
        const x = tip.x + home.x + Math.cos(phase) * roam.x + entry.x * distance + fleeX;
        const y = tip.y + home.y + Math.sin(phase * 2) * roam.y + entry.y * distance + flutter + fleeY;
        // 날아올 때는 가는 쪽을, 도착한 뒤에는 맴도는 쪽을 바라본다
        const isFacingLeft = distance > 0.05 ? entry.x > 0 : Math.sin(phase) > 0 && roam.x > 5;
        const wingFold = 0.65 + 0.35 * Math.cos(wingPhase * Math.PI * 2);
        const tilt = gsap.utils.clamp(-28, 28, fleeX * 0.6) + Math.cos(phase) * 8;
        setTransform(id, `translate(${x} ${y}) rotate(${tilt}) scale(${isFacingLeft ? -scale : scale} ${scale})`);
        flower.querySelector(`[data-part="${id}"]`)?.setAttribute('opacity', arrival > 0.01 ? '1' : '0');
        flower
            .querySelectorAll(`[data-part="${id}"] [data-part="wings"]`)
            .forEach((wings) => wings.setAttribute('transform', `scale(${wingFold} 1)`));
    });
}

function burstPollen(flower: SVGSVGElement, shape: FlowerShape, spread: number) {
    const { tip } = getStem(shape);
    gsap.fromTo(
        flower.querySelectorAll('[data-part="pollen"]'),
        { x: tip.x, y: tip.y, opacity: 1, scale: 0.4 },
        {
            x: (index) => tip.x + POLLEN_XS[index] * spread + gsap.utils.random(-4, 4),
            y: () => tip.y - gsap.utils.random(34, 58),
            scale: 1.2,
            opacity: 0,
            duration: 1.7,
            stagger: { each: 0.08, from: 'random' },
            ease: 'sine.out',
            overwrite: true,
        },
    );
}

// 나비와 벌은 저마다 포인터 반대쪽으로 밀려났다가, 포인터가 멀어지거나 가만히 있으면 용수철처럼 돌아온다
function moveVisitors(flights: VisitorFlight[], shape: FlowerShape, pointer: NearbyPointer, elapsedSeconds: number) {
    const { tip } = getStem(shape);
    pointer.alarm = Math.max(0, pointer.alarm - CALM_DOWN_PER_SECOND * elapsedSeconds);

    VISITORS.forEach(({ home, wingBeatsPerSecond }, index) => {
        const flight = flights[index];
        const awayX = tip.x + home.x - pointer.x;
        const awayY = tip.y + home.y - pointer.y;
        const distance = Math.hypot(awayX, awayY);
        const fear = Math.max(0, 1 - distance / SCARE_RADIUS) * pointer.alarm * FLEE_DISTANCE;
        // 포인터가 바로 위를 지나갈 때 방향이 갑자기 뒤집히지 않도록 가까울수록 방향을 약하게 준다
        const targetX = (awayX / (distance + 24)) * fear;
        const targetY = (awayY / (distance + 24)) * fear - fear * 0.4;
        flight.velocityX +=
            (FLEE_STIFFNESS * (targetX - flight.fleeX) - FLEE_DAMPING * flight.velocityX) * elapsedSeconds;
        flight.velocityY +=
            (FLEE_STIFFNESS * (targetY - flight.fleeY) - FLEE_DAMPING * flight.velocityY) * elapsedSeconds;
        flight.fleeX += flight.velocityX * elapsedSeconds;
        flight.fleeY += flight.velocityY * elapsedSeconds;

        const isFlying = flight.arrival < 0.95;
        const startle = isFlying ? 1 : Math.min(1, Math.hypot(flight.fleeX, flight.fleeY) / 14);
        const startledWingBeats = Math.max(STARTLED_WING_BEATS_PER_SECOND, wingBeatsPerSecond);
        flight.wingPhase += gsap.utils.interpolate(wingBeatsPerSecond, startledWingBeats, startle) * elapsedSeconds;
    });
}

export default function DeployFlower({ deployJob, isSelected, isWatching, pollCount, shouldPlant }: DeployFlowerProps) {
    const flowerRef = useRef<SVGSVGElement>(null);
    const shapeRef = useRef<FlowerShape>({ wilt: 0, bloom: 1, bend: 0, sway: 0 });
    const flightsRef = useRef<VisitorFlight[]>(
        VISITORS.map(() => ({ arrival: 0, fleeX: 0, fleeY: 0, velocityX: 0, velocityY: 0, wingPhase: 0 })),
    );
    const pointerRef = useRef<NearbyPointer>({ x: 0, y: 0, alarm: 0 });
    const previousStatusRef = useRef<DeployJob['status'] | null>(null);
    const { srl, status, applicationSrl } = deployJob;
    const targetWilt = getTargetWilt(deployJob);
    const isWilted = status === 'FAIL';
    const isSendingPollen = isWatching && isActiveJob(deployJob);
    const flowerColors = isWilted ? WILTED_FLOWER_COLORS : getFlowerColors(applicationSrl);
    const leafColor = isWilted ? '#c3b99f' : '#9dc08b';

    const { canAnimateRef, shakeStem } = useWind({
        plantRef: flowerRef,
        shapeRef,
        swayDurationSeconds: 2 + (srl % 5) * 0.25,
        draw: (elapsedSeconds) => {
            if (!flowerRef.current) return;
            moveVisitors(flightsRef.current, shapeRef.current, pointerRef.current, elapsedSeconds);
            drawFlower(flowerRef.current, shapeRef.current, flightsRef.current, gsap.ticker.time);
        },
    });

    // 배포 결과: 성공하면 나비와 벌이 날아들고, 실패하면 시든다
    useGSAP(
        () => {
            const flower = flowerRef.current;
            if (!flower) return;
            const shape = shapeRef.current;
            const flights = flightsRef.current;
            const targetArrival = status === 'SUCCESS' ? 1 : 0;
            const hasJustSucceeded = status === 'SUCCESS' && previousStatusRef.current !== null;
            previousStatusRef.current = status;

            if (!canAnimateRef.current) {
                shape.wilt = targetWilt;
                flights.forEach((flight) =>
                    Object.assign(flight, { arrival: targetArrival, fleeX: 0, fleeY: 0, wingPhase: 0 }),
                );
                drawFlower(flower, shape, flights, 0);
                return;
            }
            gsap.to(shape, { wilt: targetWilt, duration: 2.4, ease: 'power1.inOut', overwrite: 'auto' });
            flights.forEach((flight, index) => {
                gsap.to(flight, {
                    arrival: targetArrival,
                    duration: VISITORS[index].flightSeconds,
                    delay: targetArrival * index * 0.35,
                    ease: 'sine.out',
                    overwrite: 'auto',
                });
            });
            if (hasJustSucceeded) {
                gsap.fromTo(shape, { bloom: 0.8 }, { bloom: 1, duration: 1.4, ease: 'elastic.out(1.3, 0.4)' });
                burstPollen(flower, shape, 2);
            }
        },
        { scope: flowerRef, dependencies: [status, targetWilt] },
    );

    // 포인터의 위치를 기억해 두면, 화면을 그릴 때 나비와 벌이 그 반대쪽으로 달아난다
    useGSAP(
        () => {
            const flights = flightsRef.current;
            const handlePointerMove = (event: PointerEvent) => {
                const bounds = flowerRef.current?.getBoundingClientRect();
                if (!bounds) return;
                const pixelsPerUnit = bounds.height / VIEW_HEIGHT;
                Object.assign(pointerRef.current, {
                    x: (event.clientX - bounds.left) / pixelsPerUnit,
                    y: (event.clientY - bounds.top) / pixelsPerUnit,
                    alarm: 1,
                });
            };
            window.addEventListener('pointermove', handlePointerMove);
            return () => {
                window.removeEventListener('pointermove', handlePointerMove);
                gsap.killTweensOf(flights);
            };
        },
        { scope: flowerRef },
    );

    // 선택: 고른 꽃이 흔들리고, 앉아 있던 나비와 벌이 날아올랐다가 돌아온다
    useGSAP(
        () => {
            if (!isSelected || !canAnimateRef.current) return;
            shakeStem();
            flightsRef.current.forEach((flight) => {
                flight.velocityX += gsap.utils.random(-80, 80);
                flight.velocityY -= TAKE_OFF_VELOCITY;
            });
        },
        { scope: flowerRef, dependencies: [isSelected] },
    );

    // 꽃가루: 현황을 새로 불러올 때마다 한 번씩 피어올라 나비와 벌을 부른다
    useGSAP(
        () => {
            const flower = flowerRef.current;
            if (!flower || !isSendingPollen || !canAnimateRef.current) return;
            burstPollen(flower, shapeRef.current, 1);
        },
        { scope: flowerRef, dependencies: [isSendingPollen, pollCount] },
    );

    // 새로 만든 배포는 위쪽 폼에서 핀 꽃이 내려와 심어진다
    useGSAP(
        () => {
            if (!shouldPlant || !canAnimateRef.current) return;
            gsap.from('[data-part="planting"]', { y: -190, duration: 1, ease: 'bounce.out' });
            gsap.fromTo(
                '[data-part="soil-puff"]',
                { opacity: 0.9, x: 0, y: 0, scale: 0.4 },
                {
                    x: (index) => [-24, -11, 12, 25][index],
                    y: (index) => [-8, -17, -16, -7][index],
                    scale: 1.2,
                    opacity: 0,
                    duration: 0.7,
                    delay: 0.35,
                    ease: 'power2.out',
                },
            );
        },
        { scope: flowerRef },
    );

    return (
        <svg
            ref={flowerRef}
            viewBox="0 0 120 162"
            className="aspect-[120/162] h-40 w-auto shrink-0 overflow-visible sm:h-56"
            aria-hidden="true"
        >
            <g data-part="planting">
                <path
                    data-part="stem"
                    stroke={isWilted ? '#ab9f83' : '#7f9d70'}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    fill="none"
                    className="transition-[stroke] duration-1000"
                />
                {LEAVES.map(({ side }, index) => (
                    <g key={side} data-part={`leaf-${index}`}>
                        <path
                            d="M0 0 C6 -14 20 -18 31 -12 C26 0 12 5 0 0"
                            fill={leafColor}
                            className="transition-[fill] duration-1000"
                        />
                        <path
                            d="M2 -1 Q14 -8 26 -11"
                            stroke="#ffffff"
                            strokeOpacity="0.5"
                            strokeWidth="1.2"
                            fill="none"
                        />
                    </g>
                ))}
                <g data-part="head">
                    {OUTER_PETAL_ANGLES.map((angle, index) => (
                        <ellipse
                            key={angle}
                            data-part={`outer-petal-${index}`}
                            cy="-18"
                            rx="8.5"
                            ry="12"
                            fill={flowerColors.petal}
                            stroke="#ffffff"
                            strokeOpacity="0.6"
                            className="transition-[fill] duration-1000"
                        />
                    ))}
                    {INNER_PETAL_ANGLES.map((angle, index) => (
                        <g key={angle} data-part={`inner-petal-${index}`}>
                            <ellipse
                                cy="-11"
                                rx="6.5"
                                ry="9"
                                fill={flowerColors.petal}
                                className="transition-[fill] duration-1000"
                            />
                            <ellipse cy="-11" rx="6.5" ry="9" fill="#ffffff" opacity="0.35" />
                        </g>
                    ))}
                    <circle r="7.5" fill={flowerColors.center} className="transition-[fill] duration-1000" />
                </g>
                {FALLEN_PETALS.map(({ x }, index) => (
                    <g key={x} data-part={`fallen-petal-${index}`} transform="scale(0)">
                        <ellipse rx="5" ry="8" fill={WILTED_FLOWER_COLORS.petal} stroke="#bfae9f" strokeWidth="0.8" />
                    </g>
                ))}
            </g>
            {POLLEN_XS.map((x) => (
                <circle key={x} data-part="pollen" r="2.4" fill="#e3b341" opacity="0" />
            ))}
            {['far-left', 'left', 'right', 'far-right'].map((id) => (
                <circle key={id} data-part="soil-puff" cx={STEM_X} cy={GROUND_Y} r="4" fill="#a9c48d" opacity="0" />
            ))}
            <path d="M28 163 Q34 148 60 147 Q86 148 92 163 Z" fill="#b5cf9a" />

            {VISITORS.map(({ id, kind }) => (
                <g key={id} data-part={id} opacity="0">
                    {kind === 'butterfly' ? (
                        <>
                            <g data-part="wings" stroke="#5b7fb0" strokeWidth="0.9">
                                <path d="M0 -1 C-5 -15 -20 -16 -18 -5 C-17 2 -7 3 0 0" fill="#8fb4e3" />
                                <path d="M0 -1 C5 -15 20 -16 18 -5 C17 2 7 3 0 0" fill="#8fb4e3" />
                                <path d="M0 0 C-8 1 -15 6 -11 12 C-7 16 -1 8 0 2" fill="#b9d0f0" />
                                <path d="M0 0 C8 1 15 6 11 12 C7 16 1 8 0 2" fill="#b9d0f0" />
                            </g>
                            <path
                                d="M0 -6 V8 M0 -6 Q-2 -11 -5 -12 M0 -6 Q2 -11 5 -12"
                                stroke="#4b4a55"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                fill="none"
                            />
                        </>
                    ) : (
                        <>
                            <g data-part="wings" fill="#ffffff" stroke="#b5c4d0" strokeWidth="0.8" opacity="0.9">
                                <ellipse cx="-3" cy="-8" rx="3.8" ry="6.5" />
                                <ellipse cx="3" cy="-8" rx="3.8" ry="6.5" />
                            </g>
                            <ellipse rx="9" ry="6" fill="#f3c74f" stroke="#a8812a" strokeWidth="0.8" />
                            <path d="M-4 -5.2 V5.2 M0.5 -5.8 V5.8" stroke="#5a4a2a" strokeWidth="2.2" />
                            <circle cx="6" cy="-1" r="1.1" fill="#3d3423" />
                        </>
                    )}
                </g>
            ))}
        </svg>
    );
}
