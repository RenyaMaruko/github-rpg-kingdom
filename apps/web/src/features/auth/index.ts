/**
 * Auth feature - public API (barrel export).
 *
 * Other features should import from this file only,
 * never reaching into internal paths like api/ or hooks/ directly.
 * This enforces feature isolation per Architecture.md.
 */
export { getLoginUrl } from "./api/auth.api";
