/**
 * character feature の公開 API（バレルエクスポート）。
 *
 * 他の feature はこのファイル経由でのみ import すること。
 * hooks/ や components/ などの内部パスを直接参照してはいけない。
 * これは Architecture.md の feature 分離ルールを守るための仕組み。
 */
export { CharacterCard } from "./components/CharacterCard";
export { useCharacter } from "./hooks/useCharacter";
