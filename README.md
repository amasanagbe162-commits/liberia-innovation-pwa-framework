# Liberia Innovation PWA Framework

**An open-source Progressive Web App framework for modern web applications, with a focus on Next.js.**

This repository is a branded development handoff based on the upstream [Serwist](https://github.com/serwist/serwist) project. The current source packages and implementation are intentionally preserved in this preparation archive. No runtime source code, package manifests, dependency versions, APIs, or existing features have been changed here.

## Project direction

Liberia Innovation aims to build on this foundation so developers can add a capable, installable, app-like web experience to an existing website without rebuilding it with a separate native-app stack.

The intended direction includes:

- Preserve the existing service-worker, precaching, runtime-caching, framework integration, and tooling capabilities.
- Improve the developer experience for Next.js applications, including supported build workflows.
- Provide accessible app-like installation, navigation patterns, update handling, and connection/offline feedback as optional integrations.
- Improve performance and resilience on slow or unreliable networks.
- Add optional, well-documented helpers for push notifications, queued actions, and device web APIs where browser support permits.
- Keep the product PWA-first. Do not require React Native, Capacitor, Tauri, or native Android/iOS projects.

These are project goals, not claims that every enhancement is already implemented.

## Important: current status

This archive is a **source handoff for engineering work**, not a tested production release or a published package. The original implementation has not been modified or validated by this preparation step. Claude should first audit the repository, install dependencies using the declared package manager, run the existing checks, and report the baseline before implementing changes.

## Repository layout

- `packages/` — framework, service-worker, build, and utility packages.
- `examples/` — integration examples.
- `__tests__/` — test suites and fixtures.
- `CLAUDE_START_HERE.md` — detailed implementation brief and staged work plan.
- `RESEARCH_NOTES.md` — verified technical constraints and research starting points.
- `LICENSING.md` — licensing and attribution rules for this derivative project.
- `UPSTREAM_README.md` — preserved upstream README for provenance.

## Licensing and attribution

This repository contains upstream Serwist and other third-party work. The original `LICENSE` file is retained unchanged. See `LICENSING.md` before changing project/package names, publishing packages, or adding a new licence. The additional Apache-2.0 file applies only to original Liberia Innovation contributions explicitly identified as such; it does not replace or override upstream licences.

## Maintainer / project identity

**Liberia Innovation**  
Project: Liberia Innovation PWA Framework  
Website: https://liberia-innovation.amasanagbe162.workers.dev/
