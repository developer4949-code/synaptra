# SYNAPTRA product design

## Positioning

For analysts, AI engineers, and financial-services teams who need to understand business movement quickly, SYNAPTRA is a decision operating system that turns governed data into verifiable explanations, model signals, and prioritized human-approved actions.

It is not a chatbot with charts. It is an analytical system with an AI interface.

## Primary persona

**The decision owner** — a founder, operator, or finance lead who can state the business question but does not want to wait for an analyst to manually join five tables and produce a slide deck.

Secondary persona: **the analyst**, who needs to inspect, correct, reproduce, and share the work behind the answer.

## Design principles

- **Evidence before eloquence.** The answer is secondary to the calculations supporting it.
- **One question, one investigation.** The user should always know what SYNAPTRA is currently trying to prove.
- **Progressive disclosure.** Executives see the decision; analysts can open the SQL, assumptions, and raw evidence.
- **Uncertainty is a feature.** Forecast ranges, confidence, data quality, and caveats are visible.
- **Actions are explicit.** Recommendations include expected impact, owner, timeframe, and reversible next step.

## Information architecture

```text
Workspace
├── Overview
├── Investigations
│   ├── New question
│   └── Investigation detail
├── Data
│   ├── Datasets
│   ├── Quality
│   └── Metric definitions
├── Intelligence
│   ├── Forecasts
│   ├── Segments
│   └── Anomalies
└── Reports
```

## Investigation detail layout

### Header

Question, scope, time range, run status, and “Share report”.

### Answer strip

One-sentence answer, confidence label, and a compact “based on” count. Never show an unqualified LLM response.

### Evidence rail

Step timeline: interpreted question → queried warehouse → compared periods → tested drivers → retrieved context → drafted recommendation. Each step opens its artifact.

### Analysis canvas

Primary chart or decomposition on the left; driver ranking on the right. Driver cards contain magnitude, direction, segment, and a “show evidence” action.

### Decision panel

Recommendations are ranked by impact × confidence × effort. Each recommendation states the observation that caused it and the assumption that could invalidate it.

## Key states

- **Ready:** datasets connected and quality checks passed.
- **Investigating:** the system is working; show the current step and elapsed time.
- **Needs review:** ambiguous metric, poor data quality, or low model confidence.
- **Complete:** answer, evidence, assumptions, and next actions are available.
- **Failed safely:** explain which step failed and allow retry from that step.

## MVP acceptance criteria

- A user can upload four files and see a data-quality score for each.
- A user can ask a KPI question without writing SQL.
- The generated answer includes at least one reproducible SQL query and one chart.
- Every claimed driver links to a calculation and the relevant time/segment slice.
- The system refuses to invent an answer when data is missing or ambiguous.
- A report can be saved and reopened with the same inputs and model versions.

## Suggested domain model

```text
Workspace
  Dataset → DatasetVersion → TableProfile → QualityCheck
  MetricDefinition
  Investigation → InvestigationStep → EvidenceArtifact
  ForecastModel → ForecastRun
  DecisionReport → Recommendation
```

## Build order

1. Product shell and seeded retail workspace.
2. Upload, profiling, and quality states.
3. Investigation run model and evidence ledger.
4. KPI comparison and driver decomposition.
5. LLM planner with SQL allowlist and result validation.
6. Forecast and anomaly modules.
7. Report export, evaluation set, observability, and deployment.
