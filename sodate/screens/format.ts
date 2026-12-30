// 表示のための言い方
/** 入社からの月数を、年齢と月にする。22歳の4月に入社 */
export const when = (month: number) => `${22 + Math.floor(month / 12)}歳 ${((month + 3) % 12) + 1}月`;
export const yen = (man: number) => `${man}万円`;
