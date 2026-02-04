# Retention Dashboard

A React dashboard that displays revenue and logo retention cohort tables from Google Sheets invoice data.

## Features

- **Revenue Retention Table**: Shows cohort retention based on revenue over time
- **Logo Retention Table**: Shows cohort retention based on customer count over time
- **Tier Filtering**: Filter by customer tier (Tier 1, 2, 3)
- **Region Filtering**: Filter by currency/region
- **Summary Rows**: Average and weighted average (by starting revenue) for each month
- **Green Gradient Styling**: Visual indication of retention rates

## Setup

### 1. Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or select an existing one)
3. Enable the **Google Sheets API**
4. Create a Service Account:
   - Go to IAM & Admin > Service Accounts
   - Click "Create Service Account"
   - Give it a name and description
   - Click "Create and Continue"
   - Skip optional roles, click "Done"
5. Create a key for the Service Account:
   - Click on the service account
   - Go to "Keys" tab
   - Click "Add Key" > "Create new key"
   - Select JSON format
   - Download the file and save it as `credentials.json` in the project root

### 2. Share Your Google Sheet

1. Open your Google Sheet with invoice data
2. Click "Share" in the top right
3. Add the Service Account email (looks like `name@project.iam.gserviceaccount.com`)
4. Give it "Viewer" access
5. Copy the Sheet ID from the URL: `https://docs.google.com/spreadsheets/d/[SHEET_ID]/edit`

### 3. Configure Environment

1. Copy `.env.example` to `.env`:
   ```
   cp .env.example .env
   ```

2. Edit `.env` with your values:
   ```
   GOOGLE_SHEET_ID=your_sheet_id_here
   GOOGLE_SHEET_RANGE=Sheet1!A:Z
   GOOGLE_SERVICE_ACCOUNT_KEY_FILE=./credentials.json
   PORT=3001
   ```

### 4. Install Dependencies

```bash
npm install
```

### 5. Run the Application

```bash
npm run dev
```

This starts both the backend server (port 3001) and the React frontend (port 5173).

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Expected Data Format

Your Google Sheet should have columns for:

| Column | Description |
|--------|-------------|
| Customer ID/Name | Unique customer identifier |
| Invoice Date | Date of each invoice |
| Invoice Amount | Dollar amount |
| Tier (Column X) | Customer tier (Tier 1, Tier 2, Tier 3) |
| Currency | Currency code for region filtering (USD, EUR, etc.) |

The dashboard will prompt you to map your columns on first load.

## Development

- **Frontend**: React + Vite (`src/`)
- **Backend**: Express.js (`server/`)
- **Styling**: CSS with BlendAI color scheme

### Available Scripts

- `npm run dev` - Run both frontend and backend
- `npm run client` - Run frontend only
- `npm run server` - Run backend only
- `npm run build` - Build for production
