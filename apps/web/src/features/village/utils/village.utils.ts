import { BUILDING_LEVEL_SCALE } from "@github-rpg/shared";

/**
 * 村画面で使う純粋関数群。
 * 建物レベル → 画像番号の変換、次レベルまでに必要な活動数の逆算を行う。
 * UI から切り離してテスト可能にするため、副作用を持たない純粋関数として実装する。
 */

// 建物画像のレベル下限・上限。画像は 01〜10 の10段階しか存在しない
const MIN_IMAGE_LEVEL = 1;
const MAX_IMAGE_LEVEL = 10;

/**
 * 建物レベルを画像番号（ゼロ埋め2桁の文字列）に変換する。
 *
 * 画像は {prefix}_01.png 〜 {prefix}_10.png の10段階しか無いため、
 * レベルを 1〜10 にクランプしてからゼロ埋めする。
 * 例: level<=1 → "01"、level 8 → "08"、level>=10 → "10"
 */
export function levelToImageNumber(level: number): string {
  // レベルを 1〜10 の範囲に収める（小数は切り捨て）
  const clamped = Math.max(
    MIN_IMAGE_LEVEL,
    Math.min(MAX_IMAGE_LEVEL, Math.floor(level)),
  );
  // 2桁ゼロ埋めの文字列に整形する
  return String(clamped).padStart(2, "0");
}

/**
 * 建物画像のパスを組み立てる。
 * 画像は public/images/village/{prefix}_{NN}.png に配置されている。
 */
export function buildingImagePath(imagePrefix: string, level: number): string {
  return `/images/village/${imagePrefix}_${levelToImageNumber(level)}.png`;
}

/**
 * 指定したレベルに到達するために最低限必要な活動数を求める。
 *
 * 建物レベル式 level = floor(SCALE * ln(count + 1)) + 1 の逆算。
 * level 以上になる最小の count は:
 *   count = ceil(exp((level - 1) / SCALE) - 1)
 * （level=1 は活動0で達成できるため 0 を返す）
 */
export function minCountForLevel(level: number): number {
  // レベル1以下は活動0で到達できる
  if (level <= 1) {
    return 0;
  }
  // 対数式を指数で解いて最小カウントを求める
  const raw = Math.exp((level - 1) / BUILDING_LEVEL_SCALE) - 1;
  return Math.ceil(raw);
}

/**
 * 現在の活動数と建物レベルから「次レベルまであと何回の活動が必要か」を返す。
 *
 * 次レベル(currentLevel + 1)に必要な最小カウントから現在の活動数を引く。
 * 既に必要数を満たしている場合（誤差等）は 0 を返し、負の値にはしない。
 */
export function activitiesUntilNextLevel(
  currentCount: number,
  currentLevel: number,
): number {
  // 次レベルに必要な最小カウントを求める
  const needed = minCountForLevel(currentLevel + 1);
  // 残り回数を計算（負にならないよう 0 で下限を取る）
  return Math.max(0, needed - currentCount);
}
