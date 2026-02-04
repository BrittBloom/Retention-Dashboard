import React, { useState, useEffect, useMemo } from 'react';
import Filters from './Filters';
import RetentionTable from './RetentionTable';
import { calculateRetention, getFilterOptions } from '../utils/retentionCalc';
import './Dashboard.css';

function Dashboard() {
  const [invoices, setInvoices] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Pre-configured column mappings for Blend data
  const subsColumnMapping = {
    customerIdCol: 'Customer',           // Column D - customer ID like cus_xxx
    monthCreatedCol: 'Month Created',    // Column K - cohort month
    trialCancelCol: 'Cancelled within trial period', // Column M
    currencyCol: 'Currency',             // Column C
    nicknameCol: 'Nickname'              // Column G - exclude "Pulse"
  };
  
  const invoiceColumnMapping = {
    customerIdCol: 'Customer',           // Column A - customer ID like cus_xxx
    dateCol: 'Created',                  // Column E - invoice date
    amountCol: 'AUD Total',              // Column N - invoice amount
    tierCol: 'Assigned Tier',            // Column X - tier
    currencyCol: 'Currency'              // Column D
  };
  
  // Filter state
  const [selectedTier, setSelectedTier] = useState('All');
  const [selectedRegion, setSelectedRegion] = useState('All');
  const [startFromMonth1, setStartFromMonth1] = useState(false);
  
  // Fetch data from API
  useEffect(() => {
    fetchData();
  }, []);
  
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('http://localhost:3001/api/data');
      
      if (!response.ok) {
        throw new Error('Failed to fetch data');
      }
      
      const data = await response.json();
      setInvoices(data.invoices || []);
      setSubscriptions(data.subscriptions || []);
      
      console.log(`Loaded ${data.invoices?.length || 0} invoices and ${data.subscriptions?.length || 0} subscriptions`);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };
  
  // Get filter options from data
  const filterOptions = useMemo(() => {
    if (!subscriptions.length || !invoices.length) {
      return { tiers: ['All'], regions: ['All'] };
    }
    return getFilterOptions(subscriptions, invoices, subsColumnMapping, invoiceColumnMapping);
  }, [subscriptions, invoices]);
  
  // Calculate retention data
  const retentionData = useMemo(() => {
    if (!subscriptions.length || !invoices.length) {
      return null;
    }
    
    return calculateRetention({
      subscriptions,
      invoices,
      subsColumnMapping,
      invoiceColumnMapping
    }, {
      tier: selectedTier,
      region: selectedRegion,
      startFromMonth1
    });
  }, [subscriptions, invoices, selectedTier, selectedRegion, startFromMonth1]);
  
  // Count valid subscriptions (not cancelled in trial)
  const validSubsCount = useMemo(() => {
    return subscriptions.filter(sub => {
      const trialCancel = sub[subsColumnMapping.trialCancelCol];
      return !trialCancel || trialCancel.toLowerCase() !== 'yes';
    }).length;
  }, [subscriptions]);
  
  if (loading) {
    return (
      <div className="dashboard">
        <header className="dashboard-header">
          <div className="logo">
            <img src="/blend-logo.png" alt="BlendAI" className="logo-image" />
          </div>
          <h1>Retention Dashboard</h1>
        </header>
        <main className="dashboard-content">
          <div className="loading">Loading data from Google Sheets...</div>
        </main>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="dashboard">
        <header className="dashboard-header">
          <div className="logo">
            <img src="/blend-logo.png" alt="BlendAI" className="logo-image" />
          </div>
          <h1>Retention Dashboard</h1>
        </header>
        <main className="dashboard-content">
          <div className="error">
            <h3>Error Loading Data</h3>
            <p>{error}</p>
            <p>Make sure the backend server is running and your Google Sheets credentials are configured.</p>
            <button onClick={fetchData} className="retry-button">
              Retry
            </button>
          </div>
        </main>
      </div>
    );
  }
  
  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="logo">
          <img src="/blend-logo.png" alt="BlendAI" className="logo-image" />
        </div>
        <h1>Retention Dashboard</h1>
        <div className="header-actions">
          <span className="data-status">
            {validSubsCount} subscriptions | {invoices.length} invoices
          </span>
        </div>
      </header>
      
      <main className="dashboard-content">
        <Filters
          tiers={filterOptions.tiers}
          regions={filterOptions.regions}
          selectedTier={selectedTier}
          selectedRegion={selectedRegion}
          onTierChange={setSelectedTier}
          onRegionChange={setSelectedRegion}
          startFromMonth1={startFromMonth1}
          onStartMonthChange={setStartFromMonth1}
        />
        
        {retentionData && retentionData.cohorts.length > 0 ? (
          <>
            <RetentionTable
              title="Revenue Retention"
              type="revenue"
              data={retentionData.revenue.data}
              cohorts={retentionData.cohorts}
              average={retentionData.revenue.average}
              weightedAverage={retentionData.revenue.weightedAverage}
              startFromMonth1={startFromMonth1}
            />
            
            <RetentionTable
              title="Logo Retention (Customer Count)"
              type="logo"
              data={retentionData.logo.data}
              cohorts={retentionData.cohorts}
              average={retentionData.logo.average}
              weightedAverage={retentionData.logo.weightedAverage}
              startFromMonth1={startFromMonth1}
            />
          </>
        ) : (
          <div className="no-data">No retention data available. Check that subscriptions and invoices are loading correctly.</div>
        )}
      </main>
    </div>
  );
}

export default Dashboard;
