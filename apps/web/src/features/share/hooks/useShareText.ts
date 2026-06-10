import type { Character, Village } from "@github-rpg/shared";
import { JOB_DISPLAY_NAMES_JA } from "@github-rpg/shared";

const SERVICE_URL = "https://github-rpg-kingdom.com";
const HASHTAG = "#GitHubRPGKingdom";

export interface ShareTextParams {
  character: Character | null;
  village: Village | null;
}

/**
 * Generate the share text for X (Twitter).
 * Includes character level, job, village level, service URL, and hashtag.
 */
export function generateShareText(params: ShareTextParams): string {
  const { character, village } = params;

  const parts: string[] = [];

  // Character info
  if (character) {
    const jobName = JOB_DISPLAY_NAMES_JA[character.job] || character.job;
    parts.push(`Lv${character.level} ${jobName}`);
  }

  // Village info
  if (village) {
    parts.push(`Village Lv${village.level}`);
  }

  // Assemble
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
 * Generate the full X (Twitter) share URL with pre-filled text.
 */
export function generateShareUrl(params: ShareTextParams): string {
  const text = generateShareText(params);
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
}

/**
 * Hook that returns the share URL builder.
 * This is a thin wrapper for consistency with other hooks.
 */
export function useShareText(params: ShareTextParams) {
  const shareText = generateShareText(params);
  const shareUrl = generateShareUrl(params);

  const openShare = () => {
    window.open(shareUrl, "_blank", "noopener,noreferrer");
  };

  return {
    shareText,
    shareUrl,
    openShare,
  };
}
