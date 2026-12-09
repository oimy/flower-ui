import ClipboardUserSvg from '@assets/icon/clipboard-user.svg?react';
import EarthSvg from '@assets/icon/earth-asia.svg?react';
import AppPage from '@pages/app';
import HomePage from '@pages/home';
import type { ReactNode } from 'react';

export interface RouteMilestone {
    title: string;
    path: string;
    page: ReactNode;
    icon: React.FunctionComponent<React.SVGProps<SVGSVGElement>>;
    hasSeparator?: boolean;
    width: number;
    height: number;
    disabled?: boolean;
}

export const ROUTE_MILESTONES: RouteMilestone[] = [
    {
        title: 'Flower - 홈',
        path: '/',
        page: <HomePage />,
        icon: EarthSvg,
        width: 24,
        height: 24,
    },
    {
        title: 'Flower - 애플리케이션',
        path: '/app',
        page: <AppPage />,
        icon: ClipboardUserSvg,
        width: 24,
        height: 24,
    },
];
