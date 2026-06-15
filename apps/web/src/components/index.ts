/**
 * 共有コンポーネントの公開API（バレルエクスポート）。
 *
 * 特定のフィーチャーに属さず、複数画面から使うコンポーネントをここから提供する。
 * フィーチャー間の直接 import を避けるため、サイドバー等の共通UIはこの場所に集約する。
 */
export { Sidebar } from "./Sidebar";
export type { NavKey } from "./Sidebar";
export { MobileHeader } from "./MobileHeader";
