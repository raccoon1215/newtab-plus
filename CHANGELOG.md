# Changelog

## 1.1.3 — 2027-01-01
- Hide detected native Google AI navigation on the enhanced homepage only; restore it when leaving.
- Center the shortcut grid on the visible full search box, including asymmetric search controls.
- Keep native search, account controls, Doodle, chips and language links.
- Retain prior data and permissions; four automated regression suites passed and the original user confirmed the Windows Chrome result.

## 1.1.2 — compatibility test
- Detect native full-height Google AI navigation rails using viewport geometry, not Google class names.
- Offset the category sidebar and keep the shortcut grid below nearby native search controls; use local management when space is insufficient.
- Preserve the existing storage key, permissions and classic layout.
- Add geometry and content-script regression fixtures; real new-account browser verification is pending.

## 1.1.1 — 2026-12-31
- Rename the public-facing project and extension to NewTab Plus.
- Maintain compatibility with the Raccoon v1 storage key and portable backups.
- Add bilingual project documentation, product illustrations, and contribution guidance.
- Add automated regression checks and an MIT license.

## 1.1.0
- Switch the default new tab to the real Google homepage.
- Preserve native Google account controls and search, while rendering categories and quick links in an isolated extension iframe.
- Keep the local management fallback, dark/light themes and prior shortcut data.

## 1.0.x
- Initial local new-tab extension, categories, unlimited fixed-count shortcuts, drag-and-drop, and JSON backups.
