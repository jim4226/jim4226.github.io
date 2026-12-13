# HumanVector Atlas

An interactive web companion to the paper **From Clocks to Coordinates**. It shows real public ECG, MRI and CT data in the browser (a 3D heart, full brain MRI volumes, CT-derived skeleton and whole-body meshes) next to the paper's aggregate results, with the scientific limits of each result stated beside it.

**Live site:** https://jim4226.github.io/ · **Full paper (PDF, 54 pages):** [from-clocks-to-coordinates-full-paper.pdf](https://jim4226.github.io/papers/from-clocks-to-coordinates-full-paper.pdf) · **Short brief (PDF, 6 pages):** [judge brief](https://jim4226.github.io/papers/from-clocks-to-coordinates-judge-brief.pdf) · **Research code:** [jim4226/ClaudeScienceHackathon_2026](https://github.com/jim4226/ClaudeScienceHackathon_2026)

![Participant page: a real PTB-XL ECG with its subsystem clocks and A/D coordinates](docs/screenshots/participant.png)

![Atlas viewer, Brain MRI tab: a complete LEMON T1 volume with Atropos tissue labels](docs/screenshots/brain-mri.png)

Screenshots taken from a local production build (`npm run build`) of this repository.

This is a **cross-cohort evidence atlas**, not a multimodal patient digital twin: the ECG, MRI, CT, NHANES, motion and genomics panels come from independent datasets, not from one person.

## Quickstart

Requires **Node.js 22.13 or newer** (see `engines` in `package.json`). No API keys, accounts or data downloads are needed: all data the site uses is committed under `public/` and `app/data/` (about 27 MB).

```bash
git clone https://github.com/jim4226/jim4226.github.io.git
cd jim4226.github.io
npm ci             # install exact versions from package-lock.json (about 1 minute)
npm run dev        # dev server at http://localhost:3000
```

Production build (static export, the same one GitHub Pages serves):

```bash
npm run build      # writes the static site to out/
npm start          # serves out/ with `npx serve` (fetches `serve` on first run)
```

Any static file server works for `out/`, for example `python3 -m http.server 3000 -d out`.

## Checks

There is no unit-test suite. The checks CI runs are lint and a full static build:

```bash
npm run lint       # ESLint (eslint-config-next)
npm run build      # Next.js type check + static export; `npm test` is an alias for this
```

## What to look at

1. `/` (Atlas viewer): switch between a five-surface MRI-segmented heart, four complete 256³ LEMON brain MRI volumes (T1, six-class Atropos tissue, DKT groups), a 63-part CT skeleton and a 115-structure whole-body CT.
2. `/participant/`: three real, de-identified PTB-XL ECGs with their lead-II trace, subsystem clocks, A/D geometry and signed q coordinates.
3. `/results/`: a six-slide evidence deck (arrow keys, numbered rail or Previous/Next), each slide showing a result together with its limits.

## Status and scientific limits

- The three ECG profiles contain real ECG inputs and frozen HeartVector outputs only. Every other modality is separate-cohort evidence.
- The 3D heart is four chamber surfaces plus an epicardial surface, manually segmented from a separate 1.5 T MRI. Phase colours are explanatory overlays, not voltage measurements or an ECG reconstruction.
- The LEMON volumes are different participants, not before/after scans. Displayed ages are source age bins; model-derived brain age is labelled separately.
- Skeleton and whole-body meshes come from one TotalSegmentator CT subject (`s1045`). Their colours are cross-sectional volume–age correlations from 1,227 CT exams, not that subject's disease map or an ageing trajectory.
- The external QT-label association is conditional (the marginal association was null). The site makes no diagnostic claim.
- Motion is a prespecified null result; Skeletome is a prospective hypothesis screen.

## Headline numbers (from the paper, as shown on the site)

| Result | Value |
|---|---|
| Confirmatory disagreement radius (NHANES) | HR 1.010, 95% CI 0.983–1.039, LRT p = .478; n = 74,715, 2,583 deaths (null) |
| IKr perturbation direction | bootstrap median cosine 0.941, 99.99% sign stability; nominal permutation p = .033 |
| External conditional association | OR 1.225/SD, 95% CI 1.10–1.364, p = 1.92 × 10⁻⁴; n = 44,550, 386 cases |
| Brain (LEMON) | older D 0.517 vs young D 0.340; difference +0.177, p = 4.3 × 10⁻⁸, d = 0.844; n = 220 |
| CT atlas | volume-only age MAE 8.56 years, R² = .432 in 1,227 exams |
| NHANES organ systems | A_body HR 1.206, D_body HR 1.213; cross-validated C-index 0.8127 → 0.8262 → 0.8304 |
| Motion reserve test | OR 1.10, 95% CI 0.99–1.23, p = .070 (prespecified null) |
| Skeletome | 1,955 HAR substitutions screened, 722 retained; matched enrichment p = .24 (null) |

The paper is the authoritative source for methods and full results.

## Project layout

```
app/
  page.tsx, participant/, results/   the three routes
  AtlasDashboard.tsx                 system selector for the Atlas viewer
  HeartExplorer.tsx                  three.js viewer for the five heart surfaces
  BrainMRIExplorer.tsx               in-browser NIfTI rendering (T1, tissue, DKT)
  AnatomyExplorer.tsx                three.js viewer for CT skeleton / whole-body meshes
  HumanVectorAtlas.tsx               participant ECG explorer
  OrganExplorer.tsx                  NHANES organ-system dashboard
  ResultsDeck.tsx, ResultsStory.tsx  six-slide deck and long-form evidence narrative
  data/                              ECG samples, organ-system tables, CT association metadata (JSON)
public/
  models/                            heart and CT meshes (.glb)
  mri/lemon/                         LEMON T1 / Atropos / DKT volumes (.nii.gz) and manifest
  evidence/                          supporting figures
  papers/                            full paper and short brief (PDF)
docs/screenshots/                    README images
ASSET_PROVENANCE.md                  source, licence and limits for every shipped data asset
PRESENTER_SCRIPT_LAST_TWO_MINUTES.md click-by-click demo script
.github/workflows/pages.yml          CI: lint + build on PRs; build + deploy to Pages on main
```

## Deployment

`.github/workflows/pages.yml` runs `npm ci`, `npm run lint` and `npm run build` on every pull request and on pushes to `main`. On `main` it also uploads `out/` and deploys it to GitHub Pages.

## Licence and data attribution

The code is MIT-licensed (see [`LICENSE`](LICENSE)). The shipped data assets keep their own terms:

- ECG examples: [PTB-XL v1.0.3](https://physionet.org/content/ptb-xl/1.0.3/), PhysioNet, DOI [10.13026/kfzx-aw45](https://doi.org/10.13026/kfzx-aw45), CC BY 4.0.
- Heart meshes: Four-Chamber Human Heart Model (CardioMechanics), Zenodo, DOI [10.5281/zenodo.5573921](https://doi.org/10.5281/zenodo.5573921), CC BY-NC 4.0 (noncommercial use only).
- CT meshes and association metadata: [TotalSegmentator v2 dataset](https://zenodo.org/records/10047292), CC BY 4.0.
- Brain MRI: [MPI-LEMON release on INDI](https://fcon_1000.projects.nitrc.org/indi/retro/MPI_LEMON.html), listed under PDDL; the Atropos and DKT volumes are locally generated derivatives.

[`ASSET_PROVENANCE.md`](ASSET_PROVENANCE.md) is the asset-by-asset record.
