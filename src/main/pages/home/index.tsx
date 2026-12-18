import BellSvg from '@assets/icon/bell.svg?react';
import SearchSvg from '@assets/icon/search.svg?react';
import LogoSvg from '@assets/logo.svg?react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Activity, ArrowUpRight, GitBranch, Rocket, Sprout } from 'lucide-react';
import { type PointerEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import FirefliesPartial from './partials/fireflies.partial';
import FlowerPartial from './partials/flower.partial';

interface DescriptionProps {
    children: ReactNode;
    description: string;
    className?: string;
}

function Description({ children, description, className = '' }: DescriptionProps) {
    const [isVisible, setIsVisible] = useState(false);
    const [position, setPosition] = useState({ x: 0, y: 0 });

    const updatePosition = (event: PointerEvent<HTMLDivElement>) => {
        setPosition({
            x: Math.min(event.clientX + 18, window.innerWidth - 232),
            y: Math.min(event.clientY + 18, window.innerHeight - 96),
        });
    };

    return (
        <div
            className={className}
            onPointerEnter={(event) => {
                updatePosition(event);
                setIsVisible(true);
            }}
            onPointerMove={updatePosition}
            onPointerLeave={() => setIsVisible(false)}
        >
            {children}
            {isVisible &&
                createPortal(
                    <div
                        role="tooltip"
                        className="pointer-events-none fixed z-100 max-w-55 rounded-2xl bg-[#384437] px-4 py-3 text-xs leading-5 text-white shadow-[0_16px_44px_rgba(54,68,55,0.22)]"
                        style={{ left: position.x, top: position.y }}
                    >
                        {description}
                    </div>,
                    document.body,
                )}
        </div>
    );
}

const FLOWER_MENU_ITEMS = [
    { label: '파이프라인', caption: '전체 흐름 보기', href: '/', icon: GitBranch, color: '#78916e' },
    { label: '빌드 정원', caption: '성장 상태 확인', href: '/build', icon: Sprout, color: '#b29a55' },
    { label: '배포 기록', caption: '피어난 배포 보기', href: '/deploy', icon: Rocket, color: '#6f8da5' },
    {
        label: '어플리케이션',
        caption: '자원 관리하기',
        href: '/app',
        icon: Activity,
        color: '#a27e91',
    },
];
const MOBILE_VIEWPORT_QUERY = '(max-width: 767px)';
const MOBILE_FLOWER_SCALE = 0.8;
const DESKTOP_FLOWER_SCALE = 1.4;

export default function HomePage() {
    const pageRef = useRef<HTMLDivElement>(null);
    const spotlightRef = useRef<HTMLDivElement>(null);
    const spotlightXRef = useRef<((position: number) => void) | null>(null);
    const spotlightYRef = useRef<((position: number) => void) | null>(null);
    const [isFlowerOpen, setIsFlowerOpen] = useState(false);
    const [flowerScale, setFlowerScale] = useState(DESKTOP_FLOWER_SCALE);
    const handleFlowerToggle = useCallback((isOpen: boolean) => {
        setIsFlowerOpen(isOpen);
        if (isOpen && spotlightRef.current) {
            gsap.to(spotlightRef.current, { opacity: 0, duration: 0.7, ease: 'power2.out' });
        }
    }, []);

    useEffect(() => {
        const mobileViewport = window.matchMedia(MOBILE_VIEWPORT_QUERY);
        const updateFlowerScale = () => {
            setFlowerScale(mobileViewport.matches ? MOBILE_FLOWER_SCALE : DESKTOP_FLOWER_SCALE);
        };

        updateFlowerScale();
        mobileViewport.addEventListener('change', updateFlowerScale);
        return () => mobileViewport.removeEventListener('change', updateFlowerScale);
    }, []);

    useGSAP(
        () => {
            if (!spotlightRef.current) return;

            gsap.set(spotlightRef.current, { x: -600, y: -600, opacity: 0 });
            spotlightXRef.current = gsap.quickTo(spotlightRef.current, 'x', {
                duration: 0.65,
                ease: 'power3.out',
            });
            spotlightYRef.current = gsap.quickTo(spotlightRef.current, 'y', {
                duration: 0.65,
                ease: 'power3.out',
            });
        },
        { scope: pageRef },
    );

    const moveBackgroundLight = (event: PointerEvent<HTMLDivElement>) => {
        if (isFlowerOpen || event.pointerType === 'touch' || !pageRef.current || !spotlightRef.current) return;

        const pageBounds = pageRef.current.getBoundingClientRect();
        const lightRadius = spotlightRef.current.offsetWidth / 2;
        spotlightXRef.current?.(event.clientX - pageBounds.left - lightRadius);
        spotlightYRef.current?.(event.clientY - pageBounds.top - lightRadius);
        gsap.set(spotlightRef.current, { opacity: 1 });
    };

    const hideBackgroundLight = () => {
        if (!spotlightRef.current) return;
        gsap.to(spotlightRef.current, { opacity: 0, duration: 0.65, ease: 'power2.out' });
    };

    useGSAP(
        () => {
            if (!isFlowerOpen || !pageRef.current) return;

            const flowerBounds = pageRef.current.querySelector('.flower-toggle')?.getBoundingClientRect();
            if (!flowerBounds) return;

            const flowerCenterX = flowerBounds.left + flowerBounds.width / 2;
            const flowerCenterY = flowerBounds.top + flowerBounds.height / 2;
            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const menuItems = gsap.utils.toArray<HTMLElement>('.bloom-menu-item', pageRef.current);
            const panels = gsap.utils.toArray<HTMLElement>('.bloom-panel', pageRef.current);

            [...menuItems, ...panels].forEach((element, index) => {
                const bounds = element.getBoundingClientRect();
                const deltaX = flowerCenterX - (bounds.left + bounds.width / 2);
                const deltaY = flowerCenterY - (bounds.top + bounds.height / 2);

                gsap.fromTo(
                    element,
                    {
                        x: deltaX,
                        y: deltaY,
                        scale: 0.35,
                        rotation: index % 2 === 0 ? -12 : 12,
                        autoAlpha: 0,
                    },
                    {
                        x: 0,
                        y: 0,
                        scale: 1,
                        rotation: 0,
                        autoAlpha: 1,
                        duration: reducedMotion ? 0 : 0.8,
                        delay: reducedMotion ? 0 : index * 0.07,
                        ease: 'back.out(1.45)',
                        overwrite: true,
                    },
                );
            });
        },
        { scope: pageRef, dependencies: [isFlowerOpen], revertOnUpdate: true },
    );

    return (
        <div
            ref={pageRef}
            className={`relative isolate h-full min-h-180 overflow-hidden transition-colors duration-1000 ${
                isFlowerOpen ? 'bg-[#f7f8f3] text-[#30382f]' : 'bg-[#26332c] text-[#f4f3e8]'
            }`}
            onPointerMove={moveBackgroundLight}
            onPointerLeave={hideBackgroundLight}
        >
            <FirefliesPartial isActive={!isFlowerOpen} />
            <div
                ref={spotlightRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 z-0 h-[min(80vw,34rem)] w-[min(80vw,34rem)] rounded-full blur-2xl"
                style={{
                    background:
                        'radial-gradient(circle, rgba(245,255,223,0.92) 0%, rgba(203,232,193,0.52) 28%, rgba(203,232,193,0.13) 56%, transparent 72%)',
                }}
            />
            <header className="relative z-30 h-20">
                <div className="mx-auto flex h-full max-w-295 items-center justify-between px-6 lg:px-8">
                    <a href="/" className="flex items-center gap-3" aria-label="Flower 홈">
                        <LogoSvg className="h-10 w-10" aria-hidden="true" />
                    </a>

                    <div className="flex items-center gap-2">
                        <Description description="파이프라인을 검색합니다." className="inline-flex">
                            <button
                                type="button"
                                className={`grid h-10 w-10 place-items-center rounded-full transition-colors ${
                                    isFlowerOpen
                                        ? 'text-[#748071] hover:bg-[#edf1e8]'
                                        : 'text-white/75 hover:bg-white/10'
                                }`}
                                aria-label="검색"
                            >
                                <SearchSvg className="h-4 w-4" />
                            </button>
                        </Description>
                        <Description description="배포 알림을 확인합니다." className="inline-flex">
                            <button
                                type="button"
                                className={`relative grid h-10 w-10 place-items-center rounded-full transition-colors ${
                                    isFlowerOpen
                                        ? 'text-[#748071] hover:bg-[#edf1e8]'
                                        : 'text-white/75 hover:bg-white/10'
                                }`}
                                aria-label="알림"
                            >
                                <BellSvg className="h-4 w-4" />
                                <span className="status-dot absolute right-2.5 top-2 h-1.5 w-1.5 rounded-full bg-[#d48f83]" />
                            </button>
                        </Description>
                    </div>
                </div>
            </header>

            <main
                id="pipelines"
                className="relative z-10 mx-auto min-h-[calc(100vh-5rem)] max-w-295 overflow-hidden px-6 lg:px-8"
            >
                <FlowerPartial scale={flowerScale} onToggle={handleFlowerToggle} />

                {isFlowerOpen && (
                    <>
                        <nav
                            className="pointer-events-none absolute inset-x-3 top-5 z-40 flex flex-wrap justify-center gap-2 md:inset-0 md:block"
                            aria-label="Flower 메뉴"
                        >
                            {FLOWER_MENU_ITEMS.map(({ label, caption, href, icon: Icon, color }, index) => {
                                const desktopPosition = [
                                    'md:left-[5%] md:top-[26%]',
                                    'md:right-[5%] md:top-[26%]',
                                    'md:left-[5%] md:top-[59%]',
                                    'md:right-[5%] md:top-[59%]',
                                ][index];

                                return (
                                    <Description
                                        key={label}
                                        description={caption}
                                        className={`bloom-menu-item pointer-events-auto md:absolute ${desktopPosition}`}
                                    >
                                        <a
                                            href={href}
                                            className="group flex items-center gap-3 rounded-full bg-white/85 px-4 py-2.5 text-[#455141] shadow-[0_14px_38px_rgba(74,91,67,0.12)] backdrop-blur-xl transition-transform hover:-translate-y-1"
                                        >
                                            <span
                                                className="grid h-9 w-9 place-items-center rounded-full bg-[#f3f5ef]"
                                                style={{ color }}
                                            >
                                                <Icon className="h-4 w-4" />
                                            </span>
                                            <span>
                                                <span className="block text-xs font-bold">{label}</span>
                                                <span className="mt-0.5 block text-[10px] text-[#949b90]">
                                                    {caption}
                                                </span>
                                            </span>
                                            <ArrowUpRight className="ml-1 h-3.5 w-3.5 text-[#a2aa9c] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                        </a>
                                    </Description>
                                );
                            })}
                        </nav>

                        <section
                            className="absolute inset-x-3 bottom-4 z-20 grid grid-cols-2 gap-2 md:inset-0 md:block"
                            aria-label="배포 현황"
                        >
                            <Description
                                description="현재 진행 중인 소스 빌드의 상태입니다."
                                className="bloom-panel rounded-3xl bg-white/80 p-4 shadow-[0_18px_48px_rgba(74,91,67,0.12)] backdrop-blur-xl md:absolute md:left-[3%] md:top-[42%] md:w-60 md:p-5"
                            >
                                <article id="pipeline-panel">
                                    <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#98a18f]">
                                        Growing now
                                    </p>
                                    <div className="mt-2 flex items-center justify-between gap-2">
                                        <h2 id="build-panel" className="text-sm font-bold text-[#455141]">
                                            flower-ui
                                        </h2>
                                        <span className="rounded-full bg-[#f4f0dc] px-2 py-1 text-[9px] font-semibold text-[#9b8750]">
                                            BUILD
                                        </span>
                                    </div>
                                    <p className="mt-1 text-[10px] text-[#92998d]">main 브랜치가 자라는 중이에요</p>
                                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#edf0e9]">
                                        <div className="h-full w-[72%] rounded-full bg-linear-to-r from-[#b8cba9] to-[#849b75]" />
                                    </div>
                                </article>
                            </Description>

                            <Description
                                description="최근 배포 환경의 상태를 요약합니다."
                                className="bloom-panel rounded-3xl bg-white/80 p-4 shadow-[0_18px_48px_rgba(74,91,67,0.12)] backdrop-blur-xl md:absolute md:right-[3%] md:top-[42%] md:w-60 md:p-5"
                            >
                                <article id="activity-panel">
                                    <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#98a18f]">
                                        Just bloomed
                                    </p>
                                    <div className="mt-2 flex items-center gap-2">
                                        <span className="relative flex h-2.5 w-2.5">
                                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#9ab18c] opacity-40" />
                                            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#86a477]" />
                                        </span>
                                        <h2 id="deploy-panel" className="text-sm font-bold text-[#455141]">
                                            Production
                                        </h2>
                                    </div>
                                    <p className="mt-2 text-[10px] leading-4 text-[#92998d]">
                                        정원이 건강하게 피어 있어요.
                                    </p>
                                    <p className="mt-3 text-[10px] font-semibold text-[#718568]">배포 상태 · 정상</p>
                                </article>
                            </Description>
                        </section>
                    </>
                )}
            </main>
        </div>
    );
}
