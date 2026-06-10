/**
 * Character feature - public API (barrel export).
 *
 * Other features should import from this file only,
 * never reaching into internal paths like hooks/ or components/ directly.
 * This enforces feature isolation per Architecture.md.
 */
export { CharacterCard } from "./components/CharacterCard";
export { useCharacter } from "./hooks/useCharacter";
