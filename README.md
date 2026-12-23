# Aether Drift — Full SDLC & CI/CD Starter Project

**Aether Drift** is a graphics-rich neon arcade space shooter built with **TypeScript, Vite, Vitest, ESLint, and GitHub Actions** that automatically deploys to **GitHub Pages**.

It is designed specifically as a clean, industry-standard example of the full website development life cycle (SDLC):

```text
Write Code  -->  Commit & Push to GitHub  -->  GitHub Actions CI  -->  Auto Deploy to GitHub Pages
                                               (lint, typecheck,       (live website URL updated
                                                test, build)            automatically!)
```

---

## Project Structure

```text
aether-drift/
├── .github/
│   ├── workflows/
│   │   └── ci-cd.yml        # Automated CI/CD pipeline (lint -> typecheck -> test -> build -> deploy)
│   └── dependabot.yml       # Automated weekly dependency update PRs
├── src/
│   ├── game/
│   │   ├── audio.ts         # Procedural Web Audio API sound effects (no external files)
│   │   ├── constants.ts     # Color palette & game balance constants
│   │   ├── engine.ts        # requestAnimationFrame loop & DPR-aware canvas setup
│   │   ├── input.ts         # Keyboard, mouse, and touch controls
│   │   ├── math.ts          # Pure math & collision helpers (unit tested)
│   │   ├── renderer.ts      # Layered nebula, parallax stars, additive glow, ships, shockwaves
│   │   ├── state.ts         # Pure simulation logic decoupled from DOM (unit tested)
│   │   └── types.ts         # Shared TypeScript interfaces
│   ├── main.ts              # App entrypoint, HUD bindings, high score persistence
│   └── style.css            # Responsive glassmorphic UI
├── tests/
│   ├── math.test.ts         # Unit tests for math & collision helpers
│   └── state.test.ts        # Unit tests for gameplay simulation
├── index.html
├── eslint.config.js         # ESLint 9 flat config
├── tsconfig.json            # Strict TypeScript config
├── vite.config.ts           # Vite + Vitest config (relative base path for GitHub Pages)
└── package.json
```

---

## Controls

| Action | Keys / Mouse |
| --- | --- |
| Move | `WASD` or Arrow keys |
| Aim & Fire | Move mouse + Hold Left-Click (or press `Space`) |
| Phase Dash (invulnerable burst) | `Shift` or Right-Click |
| Pause / Resume | `P` or `Esc` |

---

## Step 1: Local Development (requires Node.js 20+ & Git)

If you don't have Node.js and Git installed yet on Windows, you can install them in PowerShell:

```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
```

Restart your terminal, then inside this project folder:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

### Run the same quality checks CI runs:

```bash
npm run verify
```

(This runs `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.)

> **Best practice:** After running `npm install`, commit the generated `package-lock.json` file to Git. That makes every CI build 100% reproducible with `npm ci`.

---

## Step 2: Push to GitHub & Enable Auto-Deployment

1. Create a new **public** repository on GitHub (for example, `aether-drift`). Do **not** check "Add a README".
2. In this folder, initialize Git and push to `main`:

```bash
git init -b main
git add .
git commit -m "feat: initial Aether Drift game and CI/CD pipeline"
git remote add origin https://github.com/<YOUR-USERNAME>/<YOUR-REPO>.git
git push -u origin main
```

3. Enable GitHub Pages via GitHub Actions:
   - Open your repo on GitHub → **Settings** → **Pages**
   - Under **Build and deployment → Source**, select **GitHub Actions**
4. Go to the **Actions** tab:
   - Watch the **CI / CD Pipeline** run both jobs:
     1. **Lint, Typecheck, Test & Build**
     2. **Deploy to GitHub Pages**
   - When it turns green, click the deployed URL shown right under the `deploy` job (usually `https://<YOUR-USERNAME>.github.io/<YOUR-REPO>/`).

---

## Step 3: Test a Full Change → Auto-Deploy Cycle

1. Edit something visible — for example, change the title text in `index.html` or a neon color in `src/game/constants.ts`.
2. Commit and push to a branch, open a Pull Request (optional — CI will automatically run checks on the PR!), then merge or push to `main`:

```bash
git checkout -b feat/new-color
# make your edit
git add .
git commit -m "style: tweak player neon glow color"
git push -u origin feat/new-color
```

3. Once merged to `main`, GitHub Actions automatically rebuilds, re-tests, and deploys the new live website within ~60 seconds.
