/** トップの冒頭の進み具合。client.js が書き、finale.ts が読む。p＝夜景から朝まで、g＝朝の光が満ちてからロゴの場面が終わるまで（どちらも0〜1、gは送りの段差をならした値）。gが動いたら wake を呼ぶ */
export const rise: { p: number; g: number; wake?: () => void } = { p: 0, g: 0 };
