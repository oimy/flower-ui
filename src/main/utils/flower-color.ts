interface FlowerColors {
    petal: string;
    center: string;
}

const FLOWER_COLORS: FlowerColors[] = [
    { petal: '#f3b9c4', center: '#f6dc8f' },
    { petal: '#c9b8e6', center: '#f7e3a1' },
    { petal: '#f8cf9f', center: '#d99a6c' },
    { petal: '#a9cdea', center: '#f8e6a6' },
    { petal: '#f2a99b', center: '#f9e2a5' },
];

export const WILTED_FLOWER_COLORS: FlowerColors = { petal: '#d5c5b8', center: '#c4b299' };

/** 같은 애플리케이션은 어느 페이지에서나 같은 색 꽃을 피운다. */
export function getFlowerColors(applicationSrl: number): FlowerColors {
    return FLOWER_COLORS[applicationSrl % FLOWER_COLORS.length];
}
