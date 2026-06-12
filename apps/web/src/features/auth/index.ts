/**
 * auth feature の公開 API（バレルエクスポート）。
 *
 * 他の feature はこのファイル経由でのみ import すること。
 * api/ や hooks/ などの内部パスを直接参照してはいけない。
 * これは Architecture.md の feature 分離ルールを守るための仕組み。
 */
export { getLoginUrl } from "./api/auth.api";
