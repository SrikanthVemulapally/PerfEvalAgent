# Windsurf Task: Simple Engineer & Team Performance Dashboard

## 0. Goal

Build a **very simple, single-page React app** (with a small Node/Express backend) that:

1. Lets the user **import two Excel/CSV files**:
   - **Stories file** (per engineer, with story points and epic info)
   - **Defects file** (per engineer, with severity, classification, story points)
2. Computes basic **performance metrics** for:
   - Each **engineer**
   - Each **assignment group (team)**
3. Shows metrics with **clean, modern visualizations** (but still simple):
   - A few **summary cards**
   - A **bubble chart** (circles) for individual engineers
   - A **team performance heatmap** (simple grid)
4. Highlights **top performers** and their **contributions**.
5. (Optional) Uses an **LLM endpoint** to:
   - Extract **features & enhancements** from the **epic + story descriptions** for a selected release (target version or sprint).
   - Return a **formatted release summary** grouped by epic.

Keep everything **minimal** and **single page** — no routing, no complex state machines.

---

## 1. Data & Input Assumptions

### 1.1 Stories File (example columns from screenshot)

- `Number` (e.g., STRY61481206)
- `Type` (Task, Development, Spike, etc.)
- `Short description`
- `Target version` (e.g., `SR - PIO - AI Desktop Agents v1.0`)
- `Epic`
- `Sprint`
- `Assignment group` (e.g., `Dev-AE-RPA-Jarvis`)
- `Story Points` (integer)
- `Assigned to` (engineer name)
- `State` (Complete, In Progress, etc.)

### 1.2 Defects File (example columns from screenshot)

- `Number` (e.g., DEF0748700)
- `Problem Number` (PRB…)
- `Defect classification` (Functional, …)
- `Severity` (Sev3, Sev2, Sev1, etc.)
- `State` (Fixed, In Progress, etc.)
- `Assigned to`
- `Assignment group`
- `Priority`
- `Target version`
- `Short description`
- `Story Points` (if available; otherwise treat as 0 or 1)

### 1.3 Minimal Parsing Rules

- User uploads **.csv or .xlsx**.
- For MVP, **front-end converts .xlsx → CSV** (via e.g. `sheetjs`) and parses to JSON (via `Papaparse` or equivalent).
- Normalized model:

```ts
type Story = {
  id: string;                // Number
  type: string;              // Type
  title: string;             // Short description
  targetVersion: string;
  epic: string;
  sprint: string;
  assignmentGroup: string;
  storyPoints: number;
  assignee: string;          // Assigned to
  state: string;
};

type Defect = {
  id: string;                // Number
  problemNumber: string;
  classification: string;    // Defect classification
  severity: string;          // Sev1, Sev2, Sev3...
  state: string;             // Fixed, etc.
  assignee: string;          // Assigned to
  assignmentGroup: string;
  priority: string;
  targetVersion: string;
  title: string;             // Short description
  storyPoints: number;       // default 1 if blank
};


2. Performance Scoring (Simple Logic)
2.1 Weights

Story points weight by type:

const STORY_TYPE_WEIGHT: Record<string, number> = {
  Development: 1.2,
  "User Story": 1.0,
  Task: 0.8,
  Spike: 0.6,
  default: 1.0,
};


Defect severity weight:

const DEFECT_SEVERITY_WEIGHT: Record<string, number> = {
  Sev1: 3,
  Sev2: 2,
  Sev3: 1,
  default: 1,
};

2.2 Engineer Metrics

For each engineer E:

storiesCompleted: count of stories where state in (Complete, Done, Fixed) AND assignee === E.

storyPointsCompleted: sum of storyPoints.

weightedStoryScore: Σ(storyPoints * STORY_TYPE_WEIGHT[type]).

defectsFixed: count of defects where state in (Fixed, Completed) AND assignee === E.

weightedDefectScore: Σ(storyPointsOr1 * DEFECT_SEVERITY_WEIGHT[severity]).

Overall contribution score (simple):

contributionScore = weightedStoryScore + weightedDefectScore;


Normalize scores for visualization (0–100) by dividing by max and multiplying by 100.

2.3 Team (Assignment Group) Metrics

For each assignmentGroup:

Aggregated sums of the same metrics across all engineers in that group.

avgContributionScore = teamScore / numberOfEngineersInTeam.

3. Single-Page UI: Layout & UX
3.1 Layout (Top → Bottom)

Header Bar

App title: Engineer & Team Performance

Right side: small text: Release: [Target Version dropdown] (populated from uploaded data).

Data Upload Section (Step 1)

A simple card with:

Two file inputs, side-by-side:

Upload Stories CSV/XLSX

Upload Defects CSV/XLSX

On successful parse, show a small badge: ✅ 125 stories loaded, ✅ 38 defects loaded.

Filters Bar (Step 2)

A horizontal strip with compact controls:

Dropdown: Target Version (multi-select or single select).

Dropdown: Sprint (optional).

Dropdown: Assignment group (All / specific).

Search box: filter by engineer name.

Key Metrics Cards

Simple responsive grid (2×2 or 1×4 depending width):

Total Story Points Completed (respecting filters)

Total Defects Fixed

# Engineers (with at least 1 completed item)

Top Performer (name + score + short text like "32 pts (Stories: 24, Defects: 8)")

Engineer Bubble Chart (Circle Visualization)

X-axis: Story points completed.

Y-axis: Weighted defect score.

Bubble size: Contribution score.

Bubble color: Assignment group.

On hover: show tooltip with:

Engineer name

Story points

Defects fixed

Contribution score.

Top 3 engineers highlighted with bolder stroke or glow.

Team Heatmap

Simple grid: rows = Assignment groups, columns = Stories, Defects, Score.

Each cell color intensity = normalized value (e.g., darker = higher).

Clicking a row filters the Engineer Bubble chart and the table below to that team.

Engineer Contributions Table

Simple sortable table:

Columns: Engineer, Assignment group, Story pts, Defects fixed, Score.

Sort default by Score desc.

Highlight top 3 rows (light background).

LLM Release Summary Panel (Optional)

Right-side slide-in panel or bottom section:

Controls:

Release / Target Version dropdown.

Button Generate Release Summary.

Output:

Grouped by Epic:

For each epic, bullets for:

Features

Enhancements

(Optionally) Bug Fix Themes

Single accordion or simple headings & bullet lists.

4. Tech Stack (Simple & Modern)
Frontend

React + TypeScript

Vite for bundling.

UI: TailwindCSS (for quick, clean styling).

Charts: Recharts (simple declarative React charts).

XLSX → JSON: xlsx (SheetJS) + Papaparse or xlsx alone.

State management: React hooks only (useState, useMemo).

Backend

Node.js + Express + TypeScript

Serves:

Static frontend.

Simple API endpoints for:

LLM release summary.

(Optionally) server-side CSV parsing if needed.

No database for MVP — all data in memory per request/session.

5. API Design (Very Small)
5.1 LLM Release Summary

POST /api/release-summary

Request body

{
  "targetVersion": "SR - PIO - AI Desktop Agents v1.0",
  "stories": [
    {
      "id": "STRY61481206",
      "epic": "Agentic Desktop: Full desktop automation...",
      "type": "Task",
      "title": "AI Desktop Agents | Common API Module for all the type of http operation: PUT, POST, FETCH",
      "description": "Short description and any additional notes"
    }
    // ...
  ]
}


Backend behavior (conceptual)

Build a prompt to the LLM:

System: "You are a product manager summarizing a release."

User: includes all stories for the given targetVersion, grouped by epic.

Ask LLM to output structured JSON:

{
  "targetVersion": "SR - PIO - AI Desktop Agents v1.0",
  "epicSummaries": [
    {
      "epic": "Agentic Desktop: Full desktop automation, capable of interacting with Windows apps...",
      "features": [
        "Unified Common HTTP API module supporting PUT, POST, and FETCH actions for desktop agents",
        "Actionset base setup for mouse and keyboard actions in Windows"
      ],
      "enhancements": [
        "Improved desktop connector setup workflow for easier onboarding",
        "Optimized design-time experience for application activities"
      ],
      "bugFixThemes": [
        "Stability fixes for desktop agent login and logout flows",
        "Reliability improvements in publishing activities without missing mandatory fields"
      ]
    }
  ]
}


Return JSON to frontend.

Response body

Exactly the structure above.

5.2 (Optional) Health Check

GET /api/health → { "status": "ok" } for testing.

6. Frontend Component Breakdown (Simple)

All inside a single page (e.g., App.tsx):

<App />

Owns top-level state: stories, defects, filters, metrics, releaseSummary.

Layout wrapper.

<UploadSection />

Props: onStoriesParsed(stories), onDefectsParsed(defects).

Internally uses hidden file inputs and parsing helpers.

<FiltersBar />

Props: filters, options, onChange.

Renders dropdowns and search input.

<SummaryCards />

Props: metrics.

<EngineerBubbleChart />

Props: engineerMetrics[].

<TeamHeatmap />

Props: teamMetrics[], onTeamSelect.

<EngineerTable />

Props: engineerMetrics[], selectedTeam?.

<ReleaseSummaryPanel />

Props: availableTargetVersions, summary, onGenerate(version).

No routing, no context API required.

7. Computation Flow

User uploads stories and defects.

App normalizes them into Story[] and Defect[].

App derives filters options (unique targetVersion, sprint, assignmentGroup, assignee).

When filters change:

Filter stories and defects.

Recompute:

engineerMetrics[]

teamMetrics[]

globalMetrics (for summary cards)

Render charts and tables based on computed metrics.

When user clicks Generate Release Summary:

Call /api/release-summary with filtered stories for that targetVersion.

Display returned structured summary.

8. Acceptance Criteria

Upload

 User can upload two files (stories + defects) and see basic row counts.

 Incorrect format shows a simple error message.

Filtering

 User can filter by target version, sprint, assignment group, and engineer name.

 All charts and tables update in < 1s for typical sprint sizes (< 1000 rows).

Metrics & Visuals

 Summary cards show correct totals (verified on a small test dataset).

 Bubble chart:

 Each engineer is exactly one bubble.

 Hover shows tooltip with metrics.

 Top 3 engineers visually highlighted.

 Team heatmap shows at least Stories, Defects, Score columns with color intensity.

 Clicking a team row filters engineer chart & table.

Top Performers

 Top 3 engineers by contributionScore flagged with an icon or badge.

 Each top engineer row shows a simple description:

"High story output & sev2 bug fixes" or similar based on ratios.

LLM Release Summary

 User selects a target version and clicks Generate Release Summary.

 App calls backend and displays:

 Grouped by epic.

 Separate bullet lists for Features, Enhancements, Bug Fix Themes.

 Handles error gracefully if LLM fails (shows readable message).

Non-functional

 Single page app, no navigation.

 Clean, modern UI (Tailwind + cards + simple theme).

 Works in latest Chrome/Edge.

9. Windsurf Prompt Hint

Use this document as the main spec. Example high-level prompt to Windsurf:

Implement the simple single-page React + Node app described in this markdown.
Use Vite + React + TypeScript + Tailwind + Recharts on the frontend and Node + Express + TypeScript on the backend.
Start by scaffolding the data models, metrics computation utilities, and minimal UI sections (upload, filters, summary cards, engineer bubble chart, team heatmap, engineer table, and LLM release summary panel).
