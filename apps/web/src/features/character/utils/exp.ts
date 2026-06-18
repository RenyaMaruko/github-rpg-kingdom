import { LEVEL_CONSTANTS } from "@github-rpg/shared";

/**
 * 指定したレベルに到達するのに必要な累計 EXP を推定する。
 * レベル計算式 level = round(A * ln(exp + B) + C) の逆関数で、
 * exp = e^((level - C) / A) - B として求めている。
 * キャラカードと詳細モーダルの両方で使うため utils に切り出している。
 */
export function estimateExpForLevel(level: number): number {
  const { A, B, C } = LEVEL_CONSTANTS;

  // レベル1以下は必要 EXP 0 とする
  if (level <= 1) return 0;

  // 逆関数で EXP を逆算し、負値を避けて丸める
  const exp = Math.exp((level - C) / A) - B;
  return Math.max(0, Math.round(exp));
}

/**
 * 現在レベル内での EXP 進捗をまとめて返す。
 * 現レベル開始からの獲得分・次レベルまでの必要量・進捗率・残り EXP を算出する。
 */
export function getLevelProgress(totalExp: number, level: number) {
  const expForCurrentLevel = estimateExpForLevel(level);
  const expForNextLevel = estimateExpForLevel(level + 1);
  const expInLevel = totalExp - expForCurrentLevel;
  const expNeeded = expForNextLevel - expForCurrentLevel;
  const remaining = Math.max(0, expForNextLevel - totalExp);
  const progress =
    expNeeded > 0 ? Math.min(1, Math.max(0, expInLevel / expNeeded)) : 1;

  return { expInLevel, expNeeded, remaining, progress };
}
