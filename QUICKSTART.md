# Quick Start Guide

## Setup Instructions

### 1. Configure Environment Variables

Create a `.env` file in the project root:

```bash
AZURE_OPENAI_API_KEY=your_azure_openai_api_key_here
AZURE_OPENAI_ENDPOINT=https://your-resource-name.openai.azure.com
AZURE_OPENAI_DEPLOYMENT_NAME=your_deployment_name
PORT=3001
```

**Note:** The LLM Release Summary feature requires Azure OpenAI credentials. If you don't have them, you can still use all other features of the application.

### 2. Start the Application

Run the development server:

```bash
npm run dev
```

This will start:
- **Frontend** on http://localhost:3000
- **Backend** on http://localhost:3001

### 3. Use the Application

1. **Upload Data Files**
   - Navigate to http://localhost:3000
   - Upload your Stories CSV/XLSX file
   - Upload your Defects CSV/XLSX file

2. **Apply Filters** (Optional)
   - Filter by Target Version
   - Filter by Sprint
   - Filter by Assignment Group
   - Search for specific engineers

3. **View Metrics**
   - Summary cards show key metrics
   - Bubble chart displays engineer performance
   - Team heatmap shows team-level metrics
   - Engineer table lists all contributors

4. **Generate Release Summary** (Optional - requires Azure OpenAI)
   - Select a target version
   - Click "Generate Summary"
   - View AI-generated release notes grouped by epic

## Data File Format

### Stories File Required Columns:
- Number
- Type
- Short description
- Target version
- Epic
- Sprint
- Assignment group
- Story Points
- Assigned to
- State

### Defects File Required Columns:
- Number
- Problem Number
- Defect classification
- Severity
- State
- Assigned to
- Assignment group
- Priority
- Target version
- Short description
- Story Points

## Troubleshooting

### Port Already in Use
If port 3000 or 3001 is already in use, you can change them:
- Frontend: Edit `vite.config.ts` and change the `server.port` value
- Backend: Change `PORT` in your `.env` file

### File Upload Issues
- Ensure your CSV/XLSX files have the required columns
- Check that column names match exactly (case-sensitive)
- Verify that Story Points are numeric values

### LLM Summary Not Working
- Verify your Azure OpenAI credentials are set in `.env`
- Check that your Azure OpenAI deployment is active and accessible
- Ensure the deployment name matches your Azure OpenAI deployment
- Ensure the backend server is running on port 3001

## Production Build

To build for production:

```bash
npm run build
npm start
```

The built application will be served from the `dist` folder.
