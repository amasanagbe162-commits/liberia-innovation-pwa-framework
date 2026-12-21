# Claude engineering handoff — Liberia Innovation PWA Framework

## Mission

Continue from this exact repository and evolve it into **Liberia Innovation PWA Framework**, an open-source, production-quality, PWA-first toolkit for Next.js developers. The ambition is that a developer can add a professional, installable, app-like web experience to an existing website without having to rebuild it with a separate native-app technology stack.

This is NOT a native app converter, website builder, hosted PWA service, database, or replacement for the developer's hosting/domain. It is a framework/library that runs as part of the developer's existing web project.

## Non-negotiable rules

1. Begin with a full repository audit. Do not start by rewriting code.
2. Preserve all existing upstream functionality, public APIs, package behaviour, examples, and tests unless a specific change is justified and proven backwards-compatible.
3. Preserve upstream copyright notices, attribution, and licences. Read `LICENSING.md`. Never delete or overwrite the original root MIT `LICENSE` or claim all upstream code is relicensed by Liberia Innovation.
4. Do not replace the build system, package manager, test runner, or framework integration merely for preference.
5. Do not introduce React Native, Capacitor, Tauri, native Android/iOS projects, or a requirement for a separate native app. Keep the product PWA-first.
6. Do not add a database, hosted backend, proprietary account, or paid service as a framework requirement.
7. Do not claim browser capabilities are universal. Feature-detect, progressive-enhance, document compatibility, and provide fallbacks.
8. Do not globally disable browser zoom or block assistive technology. Accessibility is a release requirement.
9. Do not cache private/authenticated API responses by default. Protect user data and define safe cache rules.
10. Do not publish packages or deploy anything without explicit approval from the repository owner.
11. Keep the framework's core engine headless. UI helpers must be optional and framework-agnostic where practical.
12. Make changes in small reviewable stages. After each stage run relevant tests, type checks, lint, build, and compatibility checks.

## Stage 0 — Establish the baseline (no code changes)

- Read the complete repository, package manifests, workspace config, lockfile, package scripts, CI workflows, tests, examples, and licences.
- Confirm the upstream commit/version represented by this source archive; compare with the official upstream repository and note divergence.
- Identify every package and its responsibility. Pay special attention to `packages/next`, `packages/turbo`, `packages/webpack-plugin`, `packages/core`, `packages/build`, `packages/cli`, `packages/window`, `packages/streams`, and `packages/utils`.
- Determine the current supported Next.js versions, React versions, Node versions, bundlers, and build modes from actual code/tests and official docs. Do not infer support from package names.
- Install using the package manager and version specified in the repository. Run baseline install, build, tests, lint, and typecheck where possible.
- Record exact commands, failures, warnings, and environment. Do not silently fix pre-existing failures.
- Produce `AUDIT_BASELINE.md` with architecture map, package map, API surface, compatibility matrix, test baseline, dependency/licence inventory, risks, and recommended order of work.

## Stage 1 — Product architecture and naming

- Propose a package and namespace migration plan from Serwist names to a Liberia Innovation identity without breaking the existing source or APIs.
- Check npm package-name and scope availability before selecting names. Do not assume `@liberia-innovation/*` is available.
- Consider a gradual compatibility path: old package names remain usable while new names are introduced, with deprecation only after migration documentation and tests exist.
- Define product layers:
  - Core service-worker runtime and caching engine.
  - Build and bundler integrations.
  - Next.js adapter.
  - Optional PWA configuration/manifest helpers.
  - Optional app-experience helpers (install UI, update UI, offline status, connection status, accessible navigation primitives).
  - Optional diagnostics and developer tooling.
- Keep core separate from UI. A developer who only needs a service worker should not download or configure UI features.
- Produce `ARCHITECTURE.md` and an API compatibility plan before coding.

## Stage 2 — Next.js developer experience

Research and support current stable Next.js patterns. Audit both App Router and Pages Router where relevant. Verify compatibility with Webpack and Turbopack/configurator workflows against official current Serwist/Next.js documentation and actual tests.

Target developer experience:
- A short, predictable installation path.
- A minimal, typed configuration with safe defaults.
- A clear service-worker entry point and output path.
- A first-run diagnostic that explains common configuration/build mistakes.
- Development mode that avoids stale service workers and confusing cache behaviour.
- Production build integration that is deterministic and reproducible.
- Support for `basePath`, asset prefixes, sub-path deployments, custom origins, redirects, and CDN deployments where technically supported.
- Clear examples for App Router, Pages Router, TypeScript, JavaScript, monorepos, and supported bundlers.
- No hidden assumptions about Cloudflare, Vercel, or a specific host.

Do not advertise compatibility until automated CI verifies it.

## Stage 3 — PWA capability improvements

Design each feature as an optional module with documented browser support, graceful fallback, and tests.

### A. Install and app identity
- Manifest generation/validation helpers.
- Icons, maskable icons, theme/background colours, display mode, scope, start URL, screenshots, and shortcuts validation.
- Installability diagnostics and platform-aware install instructions.
- Install prompt helper that respects browser rules and never repeatedly nags users.
- Do not promise that every browser exposes the same install prompt API.

### B. App-like experience (web only)
- Optional accessible navigation patterns, bottom navigation examples, app header patterns, safe-area inset helpers, and responsive layouts.
- Optional standalone-mode detection and platform-specific UI guidance.
- Gesture helpers only where they do not conflict with browser navigation or accessibility.
- Zoom behaviour must preserve user accessibility. Never set user-scalable=no or globally prevent pinch zoom. If a developer wants an app-like fixed layout, provide an opt-in layout utility that still permits accessible text resizing and user zoom.
- Clearly state that the framework does not magically transform arbitrary site UI; developers still design their own interface or use optional examples/components.

### C. Offline and caching
- Typed cache strategies and route/resource rules.
- Precache and runtime cache diagnostics.
- Cache versioning, cleanup, expiration, quota handling, and stale asset recovery.
- Offline fallback pages and optional offline route patterns.
- Network-first/cache-first/stale-while-revalidate recipes with clear use cases.
- Do not cache authenticated responses, personal data, payment details, or private messages by default.
- Provide logout/account-switch cleanup hooks and examples.
- Test cache invalidation across deployments and service-worker updates.

### D. Connection and performance intelligence
- Optional online/offline state helper with clear distinction between `navigator.onLine` and actual server reachability.
- Connection-quality hints only where browser APIs exist; never treat estimates as guarantees.
- Image/media recommendations for constrained connections, but do not silently rewrite application content.
- Preload/prefetch only when safe and measurable.
- Measure startup time, cache hit rates, precache size, and service-worker update outcomes without collecting personal data by default.
- Add configurable budgets and warnings for oversized precache manifests.

### E. Updates and reliability
- Detect waiting service workers and provide a safe update notification API.
- Avoid surprise reloads that destroy unsaved user work.
- Provide explicit user-controlled update/reload flows and a documented opt-in immediate activation mode.
- Handle failed installation, corrupted cache, rollback/recovery, and old-client/new-worker compatibility.

### F. Background tasks and notifications
- Optional push notification helpers and secure subscription lifecycle examples.
- Optional queued-request/background-sync abstraction with persistent queue, idempotency guidance, retries, expiration, conflict handling, and user-visible status.
- Background Sync is not broadly available in all browsers: feature-detect and provide foreground retry fallback. Never guarantee execution while the app is closed.
- Never store notification private keys or secrets in client code. Document server-side responsibilities; do not add a hosted backend requirement.

### G. Device capabilities
- Provide recipes or wrappers for supported web APIs such as share, clipboard, camera/media capture, geolocation, and file handling where applicable.
- Do not emulate native APIs or claim full native parity.
- Require permission-aware UX and graceful unsupported-browser fallbacks.

### H. Accessibility, privacy, and security
- WCAG-oriented examples and keyboard/screen-reader checks for optional UI.
- Respect reduced motion, colour contrast, zoom, and text scaling.
- Secure service-worker scope and asset paths.
- Validate message origins and message payloads between page and service worker.
- Avoid sensitive data in Cache Storage and IndexedDB unless explicitly designed with threat modelling.
- Document HTTPS requirements and secure-context limitations.
- Include dependency scanning, licence scanning, and security review in CI.

## Stage 4 — Developer tooling and observability

- Add a CLI only if the audit confirms a clear need and it can remain optional.
- Provide `doctor`/diagnostics output for manifest, service-worker registration, scope, build output, cache size, and common hosting misconfiguration.
- Add actionable errors with remediation links.
- Add local preview/testing recipes for install, offline, update, and cache behaviour.
- Provide a debug mode that can be disabled in production and does not expose secrets.

## Stage 5 — Testing and release readiness

Build a test matrix covering:
- Supported Next.js versions and App/Pages Router.
- Supported Webpack/Turbopack/configurator modes as established by evidence.
- Chromium, Firefox, and WebKit where applicable; Android Chrome and iOS Safari real-device testing for install and platform-specific behaviours.
- Online, offline, flaky/slow network, first visit, repeat visit, update, rollback, logout, and account switching.
- Large applications, monorepos, sub-path deployments, and custom base paths.
- Accessibility, keyboard navigation, zoom, reduced motion, and screen-reader basics.
- Cache privacy/security regression tests.

Before a production release:
- All baseline and new tests pass or documented exceptions are approved.
- Build, lint, typecheck, and package exports pass.
- API and migration docs are complete.
- Licence and attribution audit is complete.
- SBOM and dependency audit are generated.
- Browser support matrix is published.
- Changelog and semver policy are clear.
- No package is published and no deployment is performed without owner approval.

## Deliverables Claude must produce

1. `AUDIT_BASELINE.md` — factual baseline before modifications.
2. `ARCHITECTURE.md` — proposed architecture and package boundaries.
3. `ROADMAP.md` — prioritized work with dependencies and acceptance criteria.
4. `COMPATIBILITY.md` — verified browser, Next.js, React, Node, and bundler matrix.
5. `SECURITY.md` — service-worker/cache threat model and safe defaults.
6. `LICENSING.md` updates only after a complete audit; retain all upstream notices.
7. Incremental implementation with tests and changelog entries.
8. Migration guide from Serwist package names/API to the new project identity, preserving backwards compatibility where possible.

## Required working style

- Explain discoveries in concise, beginner-friendly language before major decisions.
- Separate verified facts, assumptions, and recommendations.
- Show the exact files to be changed and why before broad refactors.
- Do not claim production-ready until the release checklist is actually satisfied.
- Keep the user informed with small milestones and working evidence.

## First task for Claude

Do Stage 0 only. Do not edit runtime code. Return the architecture map, exact build/test baseline, upstream divergence, package inventory, licence findings, and top 10 improvement opportunities ranked by user value, technical risk, and implementation effort. Then wait for approval before Stage 1.
