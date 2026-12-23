# Fork changelog

## 2026-12-21

- #3: Resolve a DOM caret immediately after a rendered image to the end of its full Markdown token instead of treating a DOM child index as a source character index.
- #4: Paste HTML table and TSV matrices at a table caret or from the top-left of a selected rectangle in one transaction. Grow tables as needed and retain cells outside the pasted matrix. Plain multiline text at a normal caret remains an in-cell line break; a multi-cell rectangle accepts single-column TSV.
- Add targeted regression tests to the manual Kubuntu workflow before packaging. The existing PVE runner and Release publishing contract are unchanged.
- Full GUI/clipboard regression testing and Linux package validation are pending the manual workflow and testing on Kubuntu. No installer has been verified at the time of this commit.

- #5: Recognize standalone YAML front matter delimiters even when Obsidian places the body directly after the closing delimiter or the file ends there. Preserve YAML whitespace and render it with a localized metadata label and distinct border; escape metadata in HTML export.
- #6: Add the persistent, default-on autoCompleteCodeBlockFence preference (independent of Markdown marker pairing). When disabled, a newly typed fence stays open until the user types its matching closing line and presses Enter. Raw source mode already permits typing fences without automatic pairing.
- Correct existing table-paste type narrowing (#4) so it does not block type checking.
- Add focused regression cases for metadata, fence typing, and preference schema synchronization. Existing manual Kubuntu PVE workflow publishes .deb, AppImage, and SHA256SUMS.txt; local GUI and packaged installer verification remain pending.
- Local validation: 109 targeted Muya tests passed; Muya TypeScript check passed after the table-paste narrowing fix. Changed Muya files pass ESLint (one complexity warning in the code-state parser). Full suite observed an unrelated fancy-list/Pandoc case failure; not part of these fixes.

- Build verification for #5 and #6: [Manual Kubuntu workflow #7](https://github.com/pulipulichen/marktext/actions/runs/50837071397) succeeded on the GitHub-hosted fallback runner (prior PVE run was still queued). Built from `9099170eebedec87351212c262ee2af1d2eb32ba`. Debian package installation and system clipboard image-toolbar checks passed; the [published prerelease](https://github.com/pulipulichen/marktext/releases/tag/kubuntu-24.04-50837071397-1) contains a 139368508-byte .deb, a 177630689-byte AppImage and SHA256SUMS.txt. The local desktop preference tests passed (9/9), and desktop TypeScript checking passed with local transitive dependency resolution. Full Muya suite: 5027/5028 passing; Pandoc nested-list comparison remained the sole failure. Live GUI verification of the new metadata and preference on the user's Kubuntu workstation remains pending.

## 2026-12-23

- #7: Add Open Image with Default Application to image context menus in editing and reading modes. Resolve the rendered local file URL, decode spaces/Unicode once, and open using the OS file association after checking the local image file. Remote/data sources and ambiguous unsaved relative paths are excluded; the existing copy actions and toolbar are unchanged. Report missing files and OS/IPC failures as image-open errors.
- Add localized menu labels and error messages for all 13 desktop locales, plus context-menu regressions for local/remote paths, Windows drives, unsaved documents, missing files, shell errors, reading mode, and existing copy actions. Run these tests in the manual Kubuntu build before packaging.
- Local verification: 24 targeted tests passed; scoped ESLint reported no errors after resolving the pre-existing missing transitive globals dependency locally. Full desktop typecheck initially could not resolve transitive dayjs, iconv-lite and playwright modules. Native opening with the user's desktop association and release assets are pending the Kubuntu build and workstation validation.
- Full desktop TypeScript check subsequently passed after linking those already-installed transitive packages locally; no dependency manifest or lockfile changes were needed.

- #7 release verification: [Kubuntu build #8](https://github.com/pulipulichen/marktext/actions/runs/51296031250) succeeded on github-hosted, built from `3eea5500e466157d42a6b491b5a4997d7660cc3f`. Image context menu and image caret/spreadsheet tests, Debian installation and real clipboard image-toolbar tests passed. [Published prerelease](https://github.com/pulipulichen/marktext/releases/tag/kubuntu-24.04-51296031250-1) verified non-draft with 177631058-byte AppImage, 139366000-byte DEB, and 197-byte SHA256SUMS.txt. Native default application launch on the user's workstation remains unverified.
