# Contributing to MindPulse

Thank you for investing time in MindPulse! This guide keeps our collaboration smooth and the codebase healthy.

---

## 🌿 Branch Strategy

| Branch | Purpose |
|--------|---------|
| `main` | Production-ready, protected, deploy-on-merge |
| `develop` | Integration branch for features (optional, for larger teams) |
| `feat/*` | New features (`feat/flashcard-3d`, `feat/gemini-prompt`) |
| `fix/*` | Bug fixes (`fix/transcript-timeout`, `fix/sm2-ease-factor`) |
| `chore/*` | Maintenance (`chore/update-deps`, `chore/eslint-config`) |
| `docs/*` | Documentation only (`docs/readme-badges`, `docs/api-docs`) |

**Rule**: All work happens on a feature branch → PR → review → squash-merge to `main`.

---

## 📝 Commit Convention

We follow **Conventional Commits** (angular style):

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

| Type | When to use |
|------|-------------|
| `feat` | New user-facing feature |
| `fix` | Bug fix |
| `refactor` | Code change without behavior change |
| `perf` | Performance improvement |
| `docs` | Documentation only |
| `style` | Formatting, no logic change |
| `test` | Adding/updating tests |
| `chore` | Tooling, deps, build config |
| `ci` | CI/CD pipeline changes |

### Examples

```
feat(flashcard): add 3D flip animation with Framer Motion

fix(api): handle missing transcript gracefully with fallback

chore(deps): upgrade next to 15.5.29

docs(readme): add mermaid pipeline diagram
```

---

## ✅ Pull Request Checklist

Before requesting review, ensure:

- [ ] **TypeScript compiles**: `npx tsc --noEmit` passes (zero errors)
- [ ] **Lint clean**: `npm run lint` passes
- [ ] **Build succeeds**: `npm run build` completes
- [ ] **Tests pass**: `npm test` (when test suite exists)
- [ ] **Scoped changes**: One logical feature/fix per PR
- [ ] **Descriptive title**: Follows conventional commit format
- [ ] **Linked issue**: `Fixes #123` or `Relates to #456` in description
- [ ] **Screenshots/UI video**: For visual changes
- [ ] **Updated docs**: README, types, or comments if API changed

---

## 🏗️ Code Style & Architecture

### Component Hierarchy (Atomic Design)

```
components/
├── ui/           # Atoms: Button, Input, Card, Badge, Spinner, Icon
├── molecules/    # Composites: ModelCard, QuizQuestion, Flashcard3D
├── organisms/    # Sections: BentoGrid, LibrarySidebar, ProgressChart
├── templates/    # Page layouts: DashboardLayout, EpisodeLayout
└── pages/        # Route-specific compositions
```

### Principles

1. **Server Components by default** — Use `'use client'` only when interactivity (state, effects, browser APIs) is required.
2. **Colocation** — Keep types, utilities, and styles near their consumers.
3. **Strict typing** — No `any`; use `unknown` + type guards. Zod for runtime validation.
4. **Tailwind v4** — Use CSS variables for theming; avoid arbitrary values in components.
5. **Framer Motion** — Prefer `motion` components; keep animations < 300ms, respect `prefers-reduced-motion`.

---

## 🧪 Testing Strategy (Future)

| Layer | Tool | Scope |
|-------|------|-------|
| Unit | Vitest | Pure functions (SM-2, validation, utils) |
| Component | React Testing Library + Vitest | UI components in isolation |
| Integration | Playwright | Critical user flows (process → dashboard → review) |
| E2E | Playwright | Full auth + library persistence |

---

## 🔧 Development Workflow

```bash
# Start dev server with Turbo
npm run dev

# Type-check in watch mode
npx tsc --noEmit --watch

# Lint + auto-fix
npm run lint -- --fix

# Format (when Prettier added)
npx prettier --write .
```

---

## 📦 Dependency Policy

- **Dependencies**: Runtime only. Prefer zero-dep utilities (e.g., `clsx`, `tailwind-merge`).
- **DevDependencies**: Tooling, types, test libs.
- **Audit monthly**: `npm audit fix` — address high/critical.
- **Lockfile**: `package-lock.json` committed; no `yarn.lock` or `pnpm-lock.yaml`.

---

## 🚀 Release Process

1. Version bump in `package.json` (semver: `patch`/`minor`/`major`)
2. `git tag v<version>` + `git push origin --tags`
3. GitHub Actions builds & deploys to Vercel (preview → production)
4. Changelog generated from conventional commits (auto via `release-it` later)

---

## 💬 Communication

- **Issues**: Bug reports, feature requests, RFCs
- **Discussions**: Design debates, Q&A, show-and-tell
- **PR comments**: Code-level feedback; resolve conversations before merge

---

## 🙏 Recognition

Contributors listed in `AUTHORS.md` (auto-generated from git). First-time contributors get a special 🎉 welcome comment.

---

*This document evolves. Propose changes via PR.*