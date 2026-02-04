import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Google Sheets configuration
const API_KEY = process.env.GOOGLE_API_KEY;

// Invoices sheet
const INVOICES_SHEET_ID = process.env.GOOGLE_SHEET_ID;
const INVOICES_RANGE = process.env.GOOGLE_SHEET_RANGE || 'Sheet1!A:Z';

// Subscriptions sheet
const SUBS_SHEET_ID = process.env.GOOGLE_SUBS_SHEET_ID;
const SUBS_RANGE = process.env.GOOGLE_SUBS_SHEET_RANGE || 'Stripe Subscriptions!A:T';

// Helper function to fetch data from Google Sheets
async function fetchSheetData(sheetId, range) {
  const encodedRange = encodeURIComponent(range);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodedRange}?key=${API_KEY}`;
  
  const response = await fetch(url);
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'Failed to fetch from Google Sheets');
  }
  
  const data = await response.json();
  const rows = data.values;
  
  if (!rows || rows.length === 0) {
    return { data: [], columns: [] };
  }
  
  // First row is headers
  const headers = rows[0];
  const items = rows.slice(1).map(row => {
    const item = {};
    headers.forEach((header, index) => {
      item[header] = row[index] || '';
    });
    return item;
  });
  
  return { data: items, columns: headers };
}

// Fetch invoice data from Google Sheets
app.get('/api/invoices', async (req, res) => {
  try {
    console.log('Fetching invoices from Google Sheets...');
    const result = await fetchSheetData(INVOICES_SHEET_ID, INVOICES_RANGE);
    console.log(`Successfully fetched ${result.data.length} invoices with ${result.columns.length} columns`);
    res.json({ invoices: result.data, columns: result.columns });
  } catch (error) {
    console.error('Error fetching invoices:', error.message);
    res.status(500).json({ error: 'Failed to fetch invoice data', details: error.message });
  }
});

// Fetch subscription data from Google Sheets
app.get('/api/subscriptions', async (req, res) => {
  try {
    console.log('Fetching subscriptions from Google Sheets...');
    const result = await fetchSheetData(SUBS_SHEET_ID, SUBS_RANGE);
    console.log(`Successfully fetched ${result.data.length} subscriptions with ${result.columns.length} columns`);
    res.json({ subscriptions: result.data, columns: result.columns });
  } catch (error) {
    console.error('Error fetching subscriptions:', error.message);
    res.status(500).json({ error: 'Failed to fetch subscription data', details: error.message });
  }
});

// Fetch both invoices and subscriptions in one call
app.get('/api/data', async (req, res) => {
  try {
    console.log('Fetching all data from Google Sheets...');
    
    const [invoicesResult, subsResult] = await Promise.all([
      fetchSheetData(INVOICES_SHEET_ID, INVOICES_RANGE),
      fetchSheetData(SUBS_SHEET_ID, SUBS_RANGE)
    ]);
    
    console.log(`Successfully fetched ${invoicesResult.data.length} invoices and ${subsResult.data.length} subscriptions`);
    
    res.json({
      invoices: invoicesResult.data,
      invoiceColumns: invoicesResult.columns,
      subscriptions: subsResult.data,
      subscriptionColumns: subsResult.columns
    });
  } catch (error) {
    console.error('Error fetching data:', error.message);
    res.status(500).json({ error: 'Failed to fetch data', details: error.message });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API Key: ${API_KEY ? API_KEY.substring(0, 8) + '...' + API_KEY.substring(API_KEY.length - 4) : 'NOT SET'}`);
  console.log(`Invoices Sheet: ${INVOICES_SHEET_ID} (${INVOICES_RANGE})`);
  console.log(`Subscriptions Sheet: ${SUBS_SHEET_ID} (${SUBS_RANGE})`);
});
