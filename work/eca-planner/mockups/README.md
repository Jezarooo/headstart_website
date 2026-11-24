# Mockup versions

Each version is a frozen build folder in the local site (`app/public/hs-mockups/eca-planner-<v>/`, not in git) with its own preview page. Going back to an earlier version means opening its page; nothing is overwritten. The source for every version lives in `../app/src/` (`AppV2.tsx`, `AppV3.tsx`, `AppV4.tsx` and matching CSS), so any version can be rebuilt with `npm run mockup:<v>`.

The preview pages are created by the local-only mu-plugin `app/public/wp-content/mu-plugins/hs-local-eca-preview.php` (not deployed, not in git). It:
- builds each page as Divi 5 content: the hero (`hs-mockups/<v>-hero.txt`, copied from `../app/divi/`) plus a full-width row with a Code module holding `[hs_eca_preview build=<folder>]`;
- rewrites a page only when the generated content changes, so edits made in the Divi builder are kept;
- clears Divi's per-page CSS cache and reloads once after a rewrite.

See the project README for the version list and URLs.
