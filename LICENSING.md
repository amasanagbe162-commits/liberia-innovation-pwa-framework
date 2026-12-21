# Licensing, copyright, and attribution

## Do not remove upstream rights notices

This repository is derived from Serwist and includes upstream code and work from other contributors. The root `LICENSE` file is the original upstream MIT licence and must remain intact with its copyright notices. The MIT licence requires the copyright and permission notice to be included in copies or substantial portions of the software. See the Open Source Initiative's MIT licence text: https://opensource.org/license/mit/.

The upstream repository also identifies Workbox, `next-pwa`, `@ducanh2912/next-pwa`, and `vite-plugin-pwa` as original works in its README. Preserve relevant attribution and inspect individual package/file notices before redistributing.

## Licence for new Liberia Innovation contributions

Original files and code newly authored by Liberia Innovation may be licensed under Apache License 2.0, provided each contribution is clearly identified as original Liberia Innovation work and does not copy or adapt upstream material in a way that would misstate its provenance. The full Apache-2.0 text is in `LICENSE-LI-ADDITIONS-APACHE-2.0`.

This is a mixed-licence repository:

- Existing upstream code remains under its applicable original licence(s), including MIT where stated.
- New, independently authored Liberia Innovation contributions may use Apache-2.0.
- Third-party dependencies retain their own licences.

Do not change the root `package.json` licence field, package-level licence fields, copyright headers, or individual package metadata until a complete package-by-package licensing audit has been done. Do not claim that the entire existing codebase has been relicensed under Apache-2.0.

## Before publishing

1. Generate a software bill of materials (SBOM) and dependency licence report.
2. Inventory copyright and licence notices across all packages, examples, tests, and vendored files.
3. Identify files with licences other than MIT and preserve their terms.
4. Add SPDX identifiers to newly authored files only, where appropriate.
5. Confirm package naming and npm scope availability before publishing.
6. Obtain qualified legal review if the project will be commercially distributed or if the licensing model changes materially.
