# Fork changelog

## 2026-12-21

- #3: Resolve a DOM caret immediately after a rendered image to the end of its full Markdown token instead of treating a DOM child index as a source character index.
- #4: Paste HTML table and TSV matrices at a table caret or from the top-left of a selected rectangle in one transaction. Grow tables as needed and retain cells outside the pasted matrix. Plain multiline text at a normal caret remains an in-cell line break; a multi-cell rectangle accepts single-column TSV.
- Add targeted regression tests to the manual Kubuntu workflow before packaging. The existing PVE runner and Release publishing contract are unchanged.
- Full GUI/clipboard regression testing and Linux package validation are pending the manual workflow and testing on Kubuntu. No installer has been verified at the time of this commit.
