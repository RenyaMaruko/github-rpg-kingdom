import type { Character, Village } from "@github-rpg/shared";
import { JOB_DISPLAY_NAMES_JA } from "@github-rpg/shared";

// シェアテキストに添えるサービスURLとハッシュタグ
const SERVICE_URL = "https://github-rpg-kingdom.com";
const HASHTAG = "#GitHubRPGKingdom";

export interface ShareTextParams {
  character: Character | null;
  village: Village | null;
}

/**
 * X（Twitter）向けの共有テキストを生成する。
 * キャラクターのレベル・職業、村のレベル、サービスURL、ハッシュタグを含める。
 */
export function generateShareText(params: ShareTextParams): string {
  const { character, village } = params;

  const parts: string[] = [];

  // キャラクター情報
  if (character) {
    const jobName = JOB_DISPLAY_NAMES_JA[character.job] || character.job;
    parts.push(`Lv${character.level} ${jobName}`);
  }

  // 村情報
  if (village) {
    parts.push(`Village Lv${village.level}`);
  }

  // 組み立て（情報が無ければ冒険開始のメッセージにフォールバック）
  const characterLine = parts.length > 0 ? parts.join(" / ") : "Adventure started!";

  const text = [
    `My GitHub RPG Kingdom: ${characterLine}`,
    "",
    `${HASHTAG}`,
    SERVICE_URL,
  ].join("\n");

  return text;
}

/**
 * 共有テキストを埋め込んだ、X（Twitter）の投稿用URLを生成する。
 */
export function generateShareUrl(params: ShareTextParams): string {
  const text = generateShareText(params);
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
}

/**
 * 共有テキスト・共有URLと、シェアを開く関数をまとめて返すフック。
 * 他のフックと使い方を揃えるための薄いラッパー。
 */
export function useShareText(params: ShareTextParams) {
  const shareText = generateShareText(params);
  const shareUrl = generateShareUrl(params);

  // 投稿用URLを新しいタブで開く
  const openShare = () => {
    window.open(shareUrl, "_blank", "noopener,noreferrer");
  };

  return {
    shareText,
    shareUrl,
    openShare,
  };
}
