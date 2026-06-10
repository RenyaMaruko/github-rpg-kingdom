/**
 * Village feature - public API (barrel export).
 *
 * Other features should import from this file only,
 * never reaching into internal paths like hooks/ or components/ directly.
 * This enforces feature isolation per Architecture.md.
 */
export { VillageCard } from "./components/VillageCard";
export { useVillage } from "./hooks/useVillage";
