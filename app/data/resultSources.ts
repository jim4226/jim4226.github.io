import transport from "./transportRobustness.json";

// These snapshots back the values shown in the deck. Moving "main" may
// contain a later analysis, so link directly to the verified files.
const atlas = "https://github.com/jim4226/jim4226.github.io/blob/601ba4e5135a20308e21d4078145811055f03cb8/";
const research = "https://github.com/jim4226/humanvector-ecg-age-clocks/blob/2214dcd86e156cc754d4cd77a3b36bed73ae1f50/";
const study = research + "electrical-body-clock/";
const results = study + "results/";
const ecg = results + "act1_ecg/";
const paper = "/papers/from-clocks-to-coordinates-full-paper.pdf#page=";

type Source = { label: string; href: string };
type Entry = {
  title: string;
  status: string;
  sample: string;
  reading: string;
  limit: string;
  sources: Source[];
};

type Example = { id: string; A: number; D: number };

function entries(record: Example) {
  const strict = transport.rhythmSensitivity.find(row => row.label === "Exclude both");
  const rhythmCheck = strict
    ? `Excluding both rhythm groups after the primary analysis left ${strict.cases} cases. The odds ratio was ${strict.oddsRatio} (95% CI ${strict.ciLow}–${strict.ciHigh}). `
    : "";

  return {
    question: {
      title: "Four clocks from one ECG",
      status: "Individual example",
      sample: `PTB-XL v1.0.3 · ${record.id}`,
      reading: `The trace is four seconds of lead II. A frozen model gives four apparent phase ages. For this record the shared shift A is ${record.A.toFixed(3)} and the disagreement D is ${record.D.toFixed(3)}. The vector q retains the direction of the differences.`,
      limit: "The three ECGs illustrate the coordinates. They cannot establish accuracy or prognosis. The MRI and CT views belong to other people.",
      sources: [
        { label: "Traces and model outputs · JSON", href: atlas + "app/data/ecgProfiles.json" },
        { label: "PTB-XL release · PhysioNet", href: "https://physionet.org/content/ptb-xl/1.0.3/" },
        { label: "Coordinate definitions · Paper p. 33", href: paper + 33 },
      ],
    },
    null: {
      title: "Disagreement and mortality",
      status: "Prespecified null",
      sample: "CODE-15 · 74,715 complete cases · 2,583 deaths",
      reading: "For each standard deviation of disagreement (D4), the hazard ratio was 1.010 (95% CI 0.983–1.039, likelihood-ratio p = 0.478). The locked model included age, sex, the shared axis and whole-ECG age.",
      limit: "The interval includes 1. This test found no evidence that D4 added mortality information under that model. It cannot rule out every smaller effect.",
      sources: [
        { label: "Primary D4 estimate · JSON", href: ecg + "reveal/reveal_result.json" },
        { label: "Locked test and cohort definition", href: ecg + "reveal/CODE_CONFIRMATORY_RESULT.md" },
        { label: "Figure 8 · Paper p. 35", href: paper + 35 },
      ],
    },
    direction: {
      title: "A direction from dofetilide",
      status: "Exploratory",
      sample: "Drug crossover study · same cohort",
      reading: "The dofetilide response defined a direction. Quinidine projected onto it within the same crossover cohort. The bootstrap median cosine of 0.941 measures stability within this sample.",
      limit: "The released gate reports raw p = 0.0326. The paper reports raw p = 0.034 and Holm-adjusted p = 0.069. The files do not explain the difference. Quinidine cannot supply independent validation here.",
      sources: [
        { label: "Direction and projection · JSON", href: ecg + "perturbation/PERTURBATION_TRANSPORT_LOCK.json" },
        { label: "Permutation gate · CSV", href: ecg + "perturbation/perturbation_direction_gate.csv" },
        { label: "Comparison of the two p-values", href: study + "CLAIM_TO_ARTIFACT_LEDGER.md#dofetilide-permutation-results" },
        { label: "Multiplicity correction · Paper p. 7", href: paper + 7 },
      ],
    },
    transport: {
      title: "A conditional QT association",
      status: "External cohort",
      sample: "Chapman–Shaoxing and Ningbo · 44,550 ECGs · 386 cases",
      reading: "The frozen direction had a marginal odds ratio of 1.000 per SD for a QT-extension label. With full adjustment the odds ratio was 1.225 (95% CI 1.100–1.364).",
      limit: rhythmCheck + "The association depends on adjustment and rhythm selection. It does not establish diagnostic performance.",
      sources: [
        { label: "All adjustment and exclusion models · CSV", href: research + transport.source },
        { label: "Figure 10 · Paper p. 37", href: paper + 37 },
      ],
    },
    atlas: {
      title: "One scan, many measurements",
      status: "Cross-sectional evidence",
      sample: "TotalSegmentator · reference s1045 · 1,227 exams",
      reading: "The 115 surfaces come from one CT scan. Each color encodes the Spearman correlation between volume and age across the cohort. The LEMON MRI and NHANES summaries use separate samples.",
      limit: "A correlation across people cannot measure change over time in s1045. Neither the MRI nor the NHANES results belong to this person.",
      sources: [
        { label: "CT structure correlations · JSON", href: atlas + "app/data/ctBodyAssociations.json" },
        { label: "CT cohort model · JSON", href: results + "ct_atlas/ct_clock_summary.json" },
        { label: "LEMON disagreement · JSON", href: results + "brain_imaging/lemon_disagreement_result.json" },
        { label: "NHANES C-index · CSV", href: results + "act2_nhanes/robustness/nhanes_cv_cindex_ladder.csv" },
        { label: "CT methods · Paper p. 30", href: paper + 30 },
      ],
    },
    boundary: {
      title: "Which records are linked?",
      status: "Evidence map",
      sample: "Person-level ECG examples · separate cohort results",
      reading: "Only the ECG trace and its clock outputs belong to the selected record. Each additional row describes a different source of evidence. The future column describes records that would be needed for longitudinal tests.",
      limit: "The matrix cannot predict an individual’s trajectory. The prespecified movement test was null. The genomic screen generates hypotheses.",
      sources: [
        { label: "Source records and transformations", href: atlas + "ASSET_PROVENANCE.md" },
        { label: "Movement analysis · JSON", href: results + "motionvector/motionvector_results.json" },
        { label: "Study claims and supporting files", href: study + "CLAIM_TO_ARTIFACT_LEDGER.md" },
        { label: "Scope of the evidence · Paper p. 19", href: paper + 19 },
      ],
    },
  } satisfies Record<string, Entry>;
}

export type ResultId = keyof ReturnType<typeof entries>;

export function resultSources(id: ResultId, profile: Example): Entry {
  return entries(profile)[id];
}
