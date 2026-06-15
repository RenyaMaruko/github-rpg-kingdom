/**
 * village フィーチャーの公開API（バレルエクスポート）。
 *
 * 他のフィーチャーはこのファイルからのみ import すること。
 * hooks/ や components/ などの内部パスを直接参照してはならない。
 * これにより Architecture.md が定めるフィーチャー間の独立性を保つ。
 */
export { VillageCard } from "./components/VillageCard";
export { useVillage } from "./hooks/useVillage";
export { VillagePage } from "./pages/VillagePage";
export { VillageMembersPage } from "./pages/VillageMembersPage";
