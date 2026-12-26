import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface AutoDeployReservation {
    buildJobSrl: number;
    applicationName: string;
}

interface AutoDeployState {
    reservations: AutoDeployReservation[];
    addReservation: (reservation: AutoDeployReservation) => void;
    removeReservation: (buildJobSrl: number) => void;
}

/** 빌드가 성공하면 이어서 배포할 작업 목록. 새로고침해도 남고, 탭을 닫으면 사라진다. */
export const useAutoDeployStore = create<AutoDeployState>()(
    persist(
        (set) => ({
            reservations: [],
            addReservation: (reservation) =>
                set(({ reservations }) => ({ reservations: [...reservations, reservation] })),
            removeReservation: (buildJobSrl) =>
                set(({ reservations }) => ({
                    reservations: reservations.filter((reservation) => reservation.buildJobSrl !== buildJobSrl),
                })),
        }),
        {
            name: 'oia-auto-deploy-storage',
            storage: createJSONStorage(() => sessionStorage),
            partialize: ({ reservations }) => ({ reservations }),
        },
    ),
);
