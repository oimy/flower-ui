import LogoSvg from '@assets/logo.svg?react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Activity, ArrowUpRight, KeyRound, Leaf, Rocket, Sprout } from 'lucide-react';
import { type PointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import FirefliesPartial from './partials/fireflies.partial';
import FlowerPartial from './partials/flower.partial';
import LatestJobsPartial from './partials/latest-jobs.partial';

const FLOWER_MENU_ITEMS = [
    {
        label: '애플리케이션',
        caption: '자원 관리하기',
        href: '/app',
        icon: Activity,
        color: '#a27e91',
        positionClass: 'md:left-[5%] md:top-[26%]',
    },
    {
        label: '빌드 정원',
        caption: '성장 상태 확인',
        href: '/build',
        icon: Sprout,
        color: '#b29a55',
        positionClass: 'md:right-[5%] md:top-[26%]',
    },
    {
        label: '배포 정원',
        caption: '피어난 배포 보기',
        href: '/deploy',
        icon: Rocket,
        color: '#6f8da5',
        positionClass: 'md:left-[5%] md:top-[62%]',
    },
    {
        label: '시크릿',
        caption: 'Vault 앱 관리하기',
        href: '/secret',
        icon: KeyRound,
        color: '#78916e',
        positionClass: 'md:right-[5%] md:top-[62%]',
    },
    {
        label: '템플릿 온실',
        caption: '의뢰 문서 만들기',
        href: '/template',
        icon: Leaf,
        color: '#5f8a80',
        positionClass: 'md:left-[5%] md:top-[76%]',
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
                    <Link to="/" className="flex items-center gap-3" aria-label="Flower 홈">
                        <LogoSvg className="h-10 w-10" aria-hidden="true" />
                    </Link>
                </div>
            </header>

            <main className="relative z-10 mx-auto min-h-[calc(100vh-5rem)] max-w-295 overflow-hidden px-6 lg:px-8">
                <FlowerPartial scale={flowerScale} onToggle={handleFlowerToggle} />

                {isFlowerOpen && (
                    <>
                        <nav
                            className="pointer-events-none absolute inset-x-3 top-5 z-40 flex flex-wrap justify-center gap-2 md:inset-0 md:block"
                            aria-label="Flower 메뉴"
                        >
                            {FLOWER_MENU_ITEMS.map(({ label, caption, href, icon: Icon, color, positionClass }) => (
                                <div
                                    key={href}
                                    className={`bloom-menu-item pointer-events-auto md:absolute ${positionClass}`}
                                >
                                    <Link
                                        to={href}
                                        className="group flex items-center gap-3 rounded-full bg-white/85 px-4 py-2.5 text-[#455141] shadow-[0_14px_38px_rgba(74,91,67,0.12)] backdrop-blur-xl transition-transform hover:-translate-y-1 motion-reduce:transition-none"
                                    >
                                        <span
                                            className="grid h-9 w-9 place-items-center rounded-full bg-[#f3f5ef]"
                                            style={{ color }}
                                        >
                                            <Icon className="h-4 w-4" aria-hidden="true" />
                                        </span>
                                        <span>
                                            <span className="block text-sm font-bold">{label}</span>
                                            <span className="mt-0.5 hidden text-xs text-[#626c5b] sm:block">
                                                {caption}
                                            </span>
                                        </span>
                                        <ArrowUpRight
                                            className="ml-1 hidden h-3.5 w-3.5 text-[#7c8575] sm:block"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </div>
                            ))}
                        </nav>

                        <LatestJobsPartial />
                    </>
                )}
            </main>
        </div>
    );
}
