# Engineer & Team Performance Dashboard

A simple, single-page React application with Node/Express backend for analyzing engineer and team performance based on stories and defects data.

## Features

- **Data Import**: Upload Stories and Defects files (CSV/XLSX)
- **Performance Metrics**: Compute metrics for engineers and teams
- **Visualizations**: 
  - Summary cards with key metrics
  - Bubble chart for individual engineers
  - Team performance heatmap
  - Sortable engineer contributions table
- **Top Performers**: Highlight top 3 performers
- **LLM Release Summary**: Generate AI-powered release summaries grouped by epic

## Tech Stack

### Frontend
- React + TypeScript
- Vite
- TailwindCSS
- Recharts
- SheetJS (xlsx) + Papaparse

### Backend
- Node.js + Express + TypeScript
- Azure OpenAI API (for LLM release summaries)

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file in the root directory:
```
AZURE_OPENAI_API_KEY=your_azure_openai_api_key_here
AZURE_OPENAI_ENDPOINT=https://your-resource-name.openai.azure.com
AZURE_OPENAI_DEPLOYMENT_NAME=your_deployment_name
PORT=3001
```

3. Run the development server:
```bash
npm run dev
```

This will start:
- Frontend on http://localhost:3000
- Backend on http://localhost:3001

## Build for Production

```bash
npm run build
npm start
```

## Usage

1. Upload your Stories CSV/XLSX file
2. Upload your Defects CSV/XLSX file
3. Use filters to narrow down data by target version, sprint, team, or engineer
4. View performance metrics and visualizations
5. (Optional) Generate AI-powered release summaries using Azure OpenAI

## Data Format

### Stories File
Required columns: Number, Type, Short description, Target version, Epic, Sprint, Assignment group, Story Points, Assigned to, State

### Defects File
Required columns: Number, Problem Number, Defect classification, Severity, State, Assigned to, Assignment group, Priority, Target version, Short description, Story Points
