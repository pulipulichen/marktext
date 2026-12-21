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
