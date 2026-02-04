import React from 'react';
import './Filters.css';

function Filters({ 
  tiers, 
  regions, 
  selectedTier, 
  selectedRegion, 
  onTierChange, 
  onRegionChange,
  startFromMonth1,
  onStartMonthChange
}) {
  return (
    <div className="filters-container">
      <div className="filter-group">
        <label htmlFor="tier-filter">Customer Tier</label>
        <select 
          id="tier-filter"
          value={selectedTier} 
          onChange={(e) => onTierChange(e.target.value)}
          className="filter-select"
        >
          {tiers.map(tier => (
            <option key={tier} value={tier}>{tier}</option>
          ))}
        </select>
      </div>
      
      <div className="filter-group">
        <label htmlFor="region-filter">Region (Currency)</label>
        <select 
          id="region-filter"
          value={selectedRegion} 
          onChange={(e) => onRegionChange(e.target.value)}
          className="filter-select"
        >
          {regions.map(region => (
            <option key={region} value={region}>{region}</option>
          ))}
        </select>
      </div>
      
      <div className="filter-group toggle-group">
        <label>Baseline Month</label>
        <div className="toggle-buttons">
          <button 
            className={`toggle-btn ${!startFromMonth1 ? 'active' : ''}`}
            onClick={() => onStartMonthChange(false)}
          >
            Month 0
          </button>
          <button 
            className={`toggle-btn ${startFromMonth1 ? 'active' : ''}`}
            onClick={() => onStartMonthChange(true)}
          >
            Month 1
          </button>
        </div>
      </div>
    </div>
  );
}

export default Filters;
