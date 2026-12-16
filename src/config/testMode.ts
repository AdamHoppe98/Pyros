/**
 * Dev-only playtest mode, switched on with `?test` in the URL: every map is open and
 * test mode plays its own talent build (enough points for the whole tree, starts maxed),
 * kept apart from the real save; see loadTestTalents. Boss timing is the same as in a
 * normal run (boss rush, SPEC.md §4.1).
 */
export const TEST_MODE = import.meta.env.DEV && new URLSearchParams(window.location.search).has('test');
