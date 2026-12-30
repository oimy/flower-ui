import type { BuildJob } from '@apis/app/build.model';
import { useGSAP } from '@gsap/react';
import useWind, { type WindShape } from '@hooks/use-wind';
import { getFlowerColors, WILTED_FLOWER_COLORS } from '@utils/flower-color';
import { isActiveJob } from '@utils/job';
import gsap from 'gsap';
import { useRef } from 'react';

interface BuildPlantProps {
    buildJob: BuildJob;
    isSelected: boolean;
    isWatching: boolean;
    pollCount: number;
    shouldDropSeed: boolean;
}

/** 0~1 비율로 나타낸 식물의 모양 */
interface PlantShape extends WindShape {
    growth: number;
    bloom: number;
    wilt: number;
}

const STEM_X = 60;
const GROUND_Y = 150;
const STEM_HEIGHT = 100;

const STEP_GROWTH: Record<BuildJob['step'], number> = { DOWNLOAD: 0.3, BUILD: 0.64, PUSH: 0.9 };

const LEAVES = [
    { position: 0.3, side: -1, appearsAt: 0.2 },
    { position: 0.52, side: 1, appearsAt: 0.42 },
    { position: 0.74, side: -1, appearsAt: 0.68 },
];

const PETAL_ANGLES = [0, 60, 120, 180, 240, 300];
const BURST_PETAL_IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
const RAINDROP_XS = [42, 50, 58, 66, 74, 80];

function getTargetShape({ status, step }: BuildJob): Pick<PlantShape, 'growth' | 'bloom' | 'wilt'> {
    switch (status) {
        case 'PENDING':
            return { growth: 0, bloom: 0, wilt: 0 };
        case 'PROGRESS':
            return { growth: STEP_GROWTH[step], bloom: 0, wilt: 0 };
        case 'SUCCESS':
            return { growth: 1, bloom: 1, wilt: 0 };
        case 'FAIL':
            return { growth: STEP_GROWTH[step], bloom: 0, wilt: 1 };
    }
}

function getStem({ growth, wilt, bend, sway }: PlantShape) {
    const height = Math.max(0, growth) * STEM_HEIGHT;
    const lean = (bend + sway) * Math.max(0, growth);
    return {
        control: { x: STEM_X + lean * 0.12, y: GROUND_Y - height * (0.6 + wilt * 0.55) },
        tip: { x: STEM_X + lean + 32 * wilt * growth, y: GROUND_Y - height * (1 - wilt * 0.38) },
    };
}

function drawPlant(plant: SVGSVGElement, shape: PlantShape) {
    const { control, tip } = getStem(shape);
    const setTransform = (part: string, x: number, y: number, angle: number, scaleX: number, scaleY = scaleX) =>
        plant
            .querySelector(`[data-part="${part}"]`)
            ?.setAttribute('transform', `translate(${x} ${y}) rotate(${angle}) scale(${scaleX} ${scaleY})`);
    const reveal = gsap.utils.clamp(0, 1.15);

    plant
        .querySelector('[data-part="stem"]')
        ?.setAttribute('d', `M${STEM_X} ${GROUND_Y} Q${control.x} ${control.y} ${tip.x} ${tip.y}`);

    LEAVES.forEach(({ position, side, appearsAt }, index) => {
        const rest = 1 - position;
        const x = rest * rest * STEM_X + 2 * rest * position * control.x + position * position * tip.x;
        const y = rest * rest * GROUND_Y + 2 * rest * position * control.y + position * position * tip.y;
        const scale = reveal((shape.growth - appearsAt) / 0.18);
        const angle = side * (shape.wilt * 62) + (shape.bend + shape.sway) * 0.5;
        setTransform(`leaf-${index}`, x, y, angle, side * scale, scale);
    });

    const tipAngle = (Math.atan2(tip.y - control.y, tip.x - control.x) * 180) / Math.PI + 90;
    const headAngle = shape.growth < 0.02 ? 0 : tipAngle;
    const budScale = reveal((shape.growth - 0.7) / 0.18);
    setTransform('sprout', tip.x, tip.y, headAngle, reveal(shape.growth / 0.2) * (1 - Math.min(1, budScale)));
    setTransform('bud', tip.x, tip.y, headAngle, budScale * (1 - gsap.utils.clamp(0, 1, shape.bloom)));
    setTransform('flower', tip.x, tip.y, headAngle * 0.6, Math.max(0, shape.bloom));
    setTransform('seed', STEM_X, GROUND_Y - 4, 18, 1 - gsap.utils.clamp(0, 1, shape.growth / 0.12));
}

function scatterPetals(plant: SVGSVGElement, shape: PlantShape) {
    const { tip } = getStem({ ...shape, growth: 1, wilt: 0 });
    gsap.fromTo(
        plant.querySelectorAll('[data-part="burst-petal"]'),
        { x: tip.x, y: tip.y, opacity: 1, scale: 0.5, rotation: 0 },
        {
            keyframes: [
                {
                    x: () => tip.x + gsap.utils.random(-46, 46),
                    y: () => tip.y - gsap.utils.random(4, 34),
                    scale: 1,
                    duration: 0.45,
                    ease: 'power2.out',
                },
                { y: () => GROUND_Y - gsap.utils.random(0, 24), opacity: 0, duration: 1.5, ease: 'sine.in' },
            ],
            rotation: () => gsap.utils.random(-260, 260),
            stagger: 0.025,
            overwrite: true,
        },
    );
}

export default function BuildPlant({ buildJob, isSelected, isWatching, pollCount, shouldDropSeed }: BuildPlantProps) {
    const plantRef = useRef<SVGSVGElement>(null);
    const shapeRef = useRef<PlantShape>({ growth: 0, bloom: 0, wilt: 0, bend: 0, sway: 0 });
    const previousStatusRef = useRef<BuildJob['status'] | null>(null);
    const { srl, status, step, applicationSrl } = buildJob;
    const isBeingWatered = isWatching && isActiveJob(buildJob);
    const isWilted = status === 'FAIL';
    const flowerColors = isWilted ? WILTED_FLOWER_COLORS : getFlowerColors(applicationSrl);
    const leafColor = isWilted ? '#c3b99f' : '#9dc08b';

    const { canAnimateRef, shakeStem } = useWind({
        plantRef,
        shapeRef,
        swayDurationSeconds: 2 + (srl % 5) * 0.25,
        draw: () => {
            if (plantRef.current) drawPlant(plantRef.current, shapeRef.current);
        },
    });

    // 성장: 빌드 상태가 바뀌면 다음 모습으로 자란다
    useGSAP(
        () => {
            const plant = plantRef.current;
            if (!plant) return;
            const shape = shapeRef.current;
            const targetShape = getTargetShape({ ...buildJob, status, step });
            const hasJustBloomed = status === 'SUCCESS' && previousStatusRef.current !== null;
            previousStatusRef.current = status;

            if (!canAnimateRef.current) {
                Object.assign(shape, targetShape);
                drawPlant(plant, shape);
                return;
            }
            gsap.to(shape, {
                growth: targetShape.growth,
                wilt: targetShape.wilt,
                duration: 1.5,
                ease: status === 'FAIL' ? 'bounce.out' : 'elastic.out(1, 0.55)',
                overwrite: 'auto',
            });
            gsap.to(shape, {
                bloom: targetShape.bloom,
                duration: 1.3,
                delay: targetShape.bloom ? 0.5 : 0,
                ease: 'elastic.out(1, 0.5)',
                onStart: () => {
                    if (hasJustBloomed) scatterPetals(plant, shape);
                },
            });
        },
        { scope: plantRef, dependencies: [status, step] },
    );

    // 선택: 고른 식물이 몸을 흔들고, 핀 꽃은 꽃잎을 날린다
    useGSAP(
        () => {
            const plant = plantRef.current;
            if (!plant || !isSelected || !canAnimateRef.current) return;
            shakeStem();
            if (shapeRef.current.bloom > 0.9) scatterPetals(plant, shapeRef.current);
        },
        { scope: plantRef, dependencies: [isSelected] },
    );

    // 비: 현황을 새로 불러올 때마다 한 번씩 내린다
    useGSAP(
        () => {
            if (!isBeingWatered || !canAnimateRef.current) return;
            gsap.fromTo(
                '[data-part="raindrop"]',
                { y: 0, opacity: 0.95 },
                { y: 108, opacity: 0, duration: 0.75, stagger: { each: 0.09, from: 'random' }, ease: 'power1.in' },
            );
        },
        { scope: plantRef, dependencies: [isBeingWatered, pollCount] },
    );

    // 씨앗: 새로 만든 빌드는 위쪽 폼에서 떨어져 흙에 박힌다
    useGSAP(
        () => {
            if (!shouldDropSeed || !canAnimateRef.current) return;
            gsap.from('[data-part="falling-seed"]', { y: -170, rotation: -200, duration: 1.1, ease: 'bounce.out' });
            gsap.fromTo(
                '[data-part="soil-puff"]',
                { opacity: 0.9, x: 0, y: 0, scale: 0.4 },
                {
                    x: (index) => [-22, -10, 11, 23][index],
                    y: (index) => [-8, -17, -16, -7][index],
                    scale: 1.2,
                    opacity: 0,
                    duration: 0.7,
                    delay: 0.38,
                    ease: 'power2.out',
                },
            );
        },
        { scope: plantRef },
    );

    return (
        <svg
            ref={plantRef}
            viewBox="0 0 120 162"
            className="aspect-[120/162] h-40 w-auto shrink-0 overflow-visible sm:h-56"
            aria-hidden="true"
        >
            <g
                className={`transition duration-500 motion-reduce:transition-none ${isBeingWatered ? 'opacity-100' : '-translate-x-5 opacity-0'}`}
            >
                {RAINDROP_XS.map((x) => (
                    <path key={x} data-part="raindrop" d={`M${x} 26 q-3 6 0 8 q3 -2 0 -8`} fill="#7fb2d1" opacity="0" />
                ))}
                <path
                    d="M42 28 a9 9 0 0 1 1 -18 a13 13 0 0 1 25 -3 a10.5 10.5 0 0 1 12 21 z"
                    fill="#ffffff"
                    stroke="#cfe0ea"
                    strokeWidth="1.5"
                />
            </g>

            <path
                data-part="stem"
                d={`M${STEM_X} ${GROUND_Y}`}
                stroke={isWilted ? '#ab9f83' : '#7f9d70'}
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
                className="transition-[stroke] duration-700"
            />
            {LEAVES.map(({ appearsAt }, index) => (
                <g key={appearsAt} data-part={`leaf-${index}`} transform="scale(0)">
                    <path
                        d="M0 0 C6 -14 20 -18 31 -12 C26 0 12 5 0 0"
                        fill={leafColor}
                        className="transition-[fill] duration-700"
                    />
                    <path d="M2 -1 Q14 -8 26 -11" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.2" fill="none" />
                </g>
            ))}
            <g data-part="sprout" transform="scale(0)">
                <path d="M0 0 C-4 -12 -14 -15 -20 -12 C-18 -3 -9 2 0 0" fill={leafColor} />
                <path d="M0 0 C4 -13 13 -17 20 -14 C18 -4 9 2 0 0" fill={leafColor} opacity="0.85" />
            </g>
            <g data-part="bud" transform="scale(0)">
                <path d="M0 -26 C11 -18 11 -4 0 2 C-11 -4 -11 -18 0 -26" fill={flowerColors.petal} />
                <path d="M0 3 C-10 2 -10 -8 -8 -13 Q-2 -6 0 -12 Q2 -6 8 -13 C10 -8 10 2 0 3" fill={leafColor} />
            </g>
            <g data-part="flower" transform="scale(0)">
                {PETAL_ANGLES.map((angle) => (
                    <ellipse
                        key={angle}
                        cy="-13"
                        rx="8.5"
                        ry="12"
                        fill={flowerColors.petal}
                        stroke="#ffffff"
                        strokeOpacity="0.55"
                        transform={`rotate(${angle})`}
                    />
                ))}
                <circle r="7.5" fill={flowerColors.center} />
            </g>
            {BURST_PETAL_IDS.map((id) => (
                <ellipse key={id} data-part="burst-petal" rx="3.5" ry="5.5" fill={flowerColors.petal} opacity="0" />
            ))}

            <g data-part="falling-seed">
                <g data-part="seed" transform={`translate(${STEM_X} ${GROUND_Y - 4}) rotate(18)`}>
                    <path d="M0 -11 C8 -5 8 6 0 9 C-8 6 -8 -5 0 -11" fill="#a9825b" />
                    <path d="M-2 -5 Q-4 0 -2 4" stroke="#e2c6a3" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                </g>
            </g>
            {[0, 1, 2, 3].map((id) => (
                <circle key={id} data-part="soil-puff" cx={STEM_X} cy={GROUND_Y} r="4" fill="#c8ad86" opacity="0" />
            ))}
            <path d="M30 163 Q34 148 60 147 Q86 148 90 163 Z" fill="#cdb48f" />
        </svg>
    );
}
