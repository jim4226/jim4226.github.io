# HumanVector Atlas

Does disagreement among four phase-specific ECG age estimates add information about mortality beyond age, sex, shared aging and whole-ECG age? **The prespecified test was null.** In the held-out CODE-15 sample (74,715 complete cases, 2,583 deaths), the adjusted hazard ratio per standard deviation of disagreement was **1.010** (95% CI 0.983–1.039, likelihood-ratio p = 0.478).

[Rotate the 3D CT and inspect the cohort](https://jim4226.github.io/jim4226/atlas/) · [See the null result](https://jim4226.github.io/results/?slide=null) · [Explore an ECG](https://jim4226.github.io/participant/) · [Open the Atlas](https://jim4226.github.io/) · [Full paper](https://jim4226.github.io/papers/from-clocks-to-coordinates-full-paper.pdf) · [Research code](https://github.com/jim4226/humanvector-ecg-age-clocks) · [Claim ledger](https://github.com/jim4226/humanvector-ecg-age-clocks/blob/main/electrical-body-clock/CLAIM_TO_ARTIFACT_LEDGER.md)

Explore three PTB-XL ECGs and their frozen model outputs alongside reference anatomy and aggregate results. **The ECG, MRI and CT records come from independent cohorts.** Switching views cannot track a single patient across modalities. See [data provenance and terms](ASSET_PROVENANCE.md). The Atlas is for research only.

Jaron Mohammed designed the study, developed software, analyzed the data and wrote the [manuscript](https://jim4226.github.io/papers/from-clocks-to-coordinates-full-paper.pdf#page=42). [Claude assisted](https://github.com/jim4226/humanvector-ecg-age-clocks/blob/main/CLAUDE_SCIENCE_METHODS.md) with hypothesis development, implementation, analysis and review. It also helped build the Atlas and label the evidence.

## Quickstart

Use **Node.js 22.13 or newer** and npm. The examples and aggregate results ship in `public/` and `app/data/`. No API keys or separate research downloads are required. The build bundles fonts from pinned npm packages.

```bash
git clone -b feat/research-claim-lens https://github.com/jim4226/jim4226.github.io.git
cd jim4226.github.io
npm ci
npm run dev        # open http://localhost:3000
```

## Checks

Stop the development server, then run the same checks as [Pages CI](.github/workflows/pages.yml).

```bash
npm run lint
npm run build      # type checks and exports the three routes to out/
npm start          # serves out/ using npx serve
```

For the optional browser check, run `npx playwright install chromium` once or point
`CHROME_PATH` at an existing Chromium or Chrome executable. After `npm run build`,
run `npm run test:browser`. It serves files from `out/` in memory and fails on a missing
or remote asset. It follows the Atlas links at four widths, checks for overlapping
controls, selects an ECG, clears an empty search, changes the electrical phase
and opens the prespecified null result. It also checks that the heart redraws,
that the phase windows match the bundled ECG samples and that the chosen phase
carries through to the participant page. At phone and desktop widths it changes
a brain MRI slice and selects a named mask in both CT models. It checks the
evidence panel on all six slides, including keyboard navigation, source paths,
paper pages and the contents of downloaded notes. It does not request external
sources. The build checks exported navigation
files and adds flat page segments when Windows exports them in subdirectories.

`npm test` is an alias for the build. There is no separate unit suite. Open `/results/?slide=null` and check the estimate and interval against the [CODE-15 result](https://github.com/jim4226/humanvector-ecg-age-clocks/blob/main/electrical-body-clock/results/act1_ecg/reveal/CODE_CONFIRMATORY_RESULT.md). The build reproduces the viewer only. To check the frozen scorer and evidence files, follow the [research reproduction guide](https://github.com/jim4226/humanvector-ecg-age-clocks/blob/main/REPRODUCE.md).

## Explore and share

- [Atlas viewer](https://jim4226.github.io/) lets you rotate a five-surface heart model, browse four brain MRI volumes and inspect 63 skeletal or 115 whole-body CT structures.
- [Participant](https://jim4226.github.io/participant/) shows a lead-II trace and the phase clocks for each ECG. **A** measures the shared shift, **D** measures disagreement and **q** retains its direction.
- [Results](https://jim4226.github.io/results/) has six slides. Use the arrow keys to step through the evidence. Copy the address to share a specific step, or open the [full narrative](https://jim4226.github.io/results/?view=full).

### Trace a beat

In Heart MRI, choose **Play phases** or select P, AV, QRS or ST–T. The shaded
interval follows the model windows of the selected PTB-XL median beat. The
walkthrough pauses on each phase for readability. Its timing does not represent
a heartbeat. The AV step highlights only the PR segment because the reference
model has no AV-node mesh. **Explore the ECG and its age estimates** opens that
example and phase in Participant.

Drag to turn the reference heart, or focus it and use the arrow keys. Use
`+` and `-` to zoom, and `0` to reset the view. **Mesh** toggles the original
triangle edges on the epicardium. Select a surface to inspect its geometry.
The desktop label follows the center of its bounding box during rotation. If 3D
is unavailable, a chart shows the four chamber volumes. Both CT views offer
a **Region or structure** menu for selecting individual masks without a pointer.

### Audit a result

In the Results deck, choose **Trace result**. Each slide identifies the sample,
explains the inference and its limits, and links directly to the paper page and
data files. Press Escape to return to the same point in the deck. **Save evidence
note** downloads a Markdown copy with the limits and source links. The note
includes the selected ECG ID only for the individual example.

For example, the Direction slide distinguishes the raw permutation p-value in
the [released gate](https://github.com/jim4226/humanvector-ecg-age-clocks/blob/2214dcd86e156cc754d4cd77a3b36bed73ae1f50/electrical-body-clock/results/act1_ecg/perturbation/perturbation_direction_gate.csv)
(0.0326) from the paper’s nominal and Holm-adjusted values (0.034 and 0.069).
The available files do not explain the difference. This result remains exploratory.

The [source map](app/data/resultSources.ts) pins GitHub files to specific revisions.
When changing a figure, check its values and limits against those files and the
bundled PDF before updating the links.

![Participant page: a real PTB-XL ECG with its subsystem clocks and A/D coordinates](docs/screenshots/participant.png)

![Atlas viewer, Brain MRI tab: a complete LEMON T1 volume with Atropos tissue labels](docs/screenshots/brain-mri.png)

Screenshots taken from a local production build (`npm run build`) of this repository.

## Status and scientific limits

- The three ECG profiles contain real ECG inputs and frozen HeartVector outputs only. Every other modality is separate-cohort evidence.
- The four chamber surfaces and epicardium come from a separate 1.5 T MRI. Phase colors illustrate anatomy. They do not measure voltage or reconstruct an ECG.
- Each LEMON volume comes from a different participant. The viewer distinguishes source age ranges from model-derived brain age.
- The skeleton and whole-body meshes share one TotalSegmentator CT record (`s1045`). Colors show cross-sectional volume–age correlations from 1,227 exams. They cannot show disease or aging in this individual.
- Quinidine came from the same crossover cohort as dofetilide. In a separate cohort, the QT-label association appeared only after adjustment. The site makes no diagnostic claim.
- The prespecified motion analysis was null. Skeletome screens hypotheses.

## Results and sources

| Result | Value |
|---|---|
| Prespecified ECG disagreement test (CODE-15) | HR 1.010 per SD, 95% CI 0.983–1.039, LRT p = .478 in 74,715 complete cases, 2,583 deaths (null) |
| Exploratory IKr perturbation direction | bootstrap median cosine 0.941, 99.99% sign stability, Holm-adjusted p = .069 in the manuscript |
| QT-extension label (Chapman–Shaoxing/Ningbo) | marginal OR 1.00, adjusted OR 1.225/SD, 95% CI 1.10–1.364, p = 1.92 × 10⁻⁴ in 44,550 records, 386 cases |
| Brain (LEMON) | older D 0.517 vs young D 0.340, difference +0.177, p = 4.3 × 10⁻⁸, d = 0.844 in 220 participants |
| CT atlas | volume-only age MAE 8.56 years, R² = .432 in 1,227 exams |
| NHANES organ systems | A_body HR 1.206, D_body HR 1.213, cross-validated C-index 0.8127 → 0.8262 → 0.8304 |
| Motion reserve test | OR 1.10, 95% CI 0.99–1.23, p = .070 (prespecified null) |
| Skeletome | 1,955 HAR substitutions screened, 722 retained, matched enrichment p = .24 (null) |

The exploratory IKr analysis has two reported nominal permutation values. [Manuscript page 7](https://jim4226.github.io/papers/from-clocks-to-coordinates-full-paper.pdf#page=7) gives p = .034 and Holm-adjusted p = .069. The [frozen protocol](https://github.com/jim4226/humanvector-ecg-age-clocks/blob/main/electrical-body-clock/results/act1_ecg/perturbation/PERTURBATION_TRANSPORT_LOCK.json#L243-L254) records p = .0326. The sources do not establish why these differ. This analysis is separate from the prespecified mortality test.

## Citation

Mohammed J. [*From Clocks to Coordinates: Controlled Human Perturbations Reveal Hidden Directions in ECG Biological Age*](https://jim4226.github.io/papers/from-clocks-to-coordinates-full-paper.pdf). Research manuscript, July 13, 2026.

The [release record](https://github.com/jim4226/humanvector-ecg-age-clocks/blob/main/HACKATHON_PROVENANCE.md) identifies the 54-page manuscript as the canonical submission. Its original repository link is preserved in the sealed PDF. Use the [current repository](https://github.com/jim4226/humanvector-ecg-age-clocks) for code. The [six-page brief](https://jim4226.github.io/papers/from-clocks-to-coordinates-judge-brief.pdf) is a historical summary.

## Project layout

```
app/
  page.tsx, participant/, results/   the three routes
  AtlasDashboard.tsx                 system selector for the Atlas viewer
  HeartExplorer.tsx, heartSurface.ts  three.js viewer for the five reference heart surfaces
  HeartPhaseGuide.tsx                recorded median beat and phase windows
  orbitLoop.ts                       shared on-demand rendering for the heart and CT viewers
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

The [MIT license](LICENSE) applies to code. Each dataset retains its own terms.

- **ECG examples** · [PTB-XL v1.0.3](https://physionet.org/content/ptb-xl/1.0.3/), PhysioNet, DOI [10.13026/kfzx-aw45](https://doi.org/10.13026/kfzx-aw45), CC BY 4.0.
- **Heart meshes** · Four-Chamber Human Heart Model (CardioMechanics), Zenodo, DOI [10.5281/zenodo.5573921](https://doi.org/10.5281/zenodo.5573921), CC BY-NC 4.0 (noncommercial use only).
- **CT meshes and association metadata** · [TotalSegmentator v2 dataset](https://zenodo.org/records/10047292), DOI [10.5281/zenodo.10047292](https://doi.org/10.5281/zenodo.10047292), CC BY 4.0.
- **Brain MRI** · [MPI-LEMON release on INDI](https://fcon_1000.projects.nitrc.org/indi/retro/MPI_LEMON.html), listed under PDDL. The Atropos and DKT volumes are locally generated derivatives. See the [dataset paper](https://doi.org/10.1038/sdata.2018.308).

[`ASSET_PROVENANCE.md`](ASSET_PROVENANCE.md) is the asset-by-asset record.
