import React from 'react';
import './RetentionTable.css';

function RetentionTable({ title, data, cohorts, average, weightedAverage, type, startFromMonth1 }) {
  if (!cohorts || cohorts.length === 0) {
    return (
      <div className="retention-table-container">
        <h2 className="table-title">{title}</h2>
        <div className="no-data">No data available</div>
      </div>
    );
  }

  // Find max months across all cohorts
  const maxMonths = Math.max(
    ...cohorts.map(cohort => data[cohort]?.percentages?.length || 0),
    0
  );

  // Generate month headers with offset based on toggle
  const monthOffset = startFromMonth1 ? 1 : 0;
  const monthHeaders = Array.from({ length: maxMonths }, (_, i) => `Month ${i + monthOffset}`);

  // Get cell color based on percentage (red-orange-yellow-green scale)
  // Multi-stop gradient for more color variation
  const getCellColor = (percentage) => {
    if (percentage === null || percentage === undefined) return 'transparent';
    
    // Color stops for below 100%
    const colorStops = [
      { pct: 0, color: [220, 38, 38] },     // Deep red
      { pct: 20, color: [239, 68, 68] },    // Red
      { pct: 40, color: [249, 115, 22] },   // Orange
      { pct: 60, color: [250, 204, 21] },   // Yellow
      { pct: 80, color: [132, 204, 22] },   // Yellow-green
      { pct: 100, color: [34, 197, 94] },   // Green
    ];
    
    // Green stops for above 100%
    const greenStops = [
      { pct: 100, color: [34, 197, 94] },   // Base green
      { pct: 120, color: [22, 163, 74] },   // Medium green
      { pct: 150, color: [21, 128, 61] },   // Dark green
      { pct: 200, color: [20, 83, 45] },    // Very dark green
      { pct: 300, color: [5, 46, 22] },     // Deepest green
    ];
    
    // Interpolate between color stops
    const interpolate = (stops, pct) => {
      // Find the two stops to interpolate between
      let lower = stops[0];
      let upper = stops[stops.length - 1];
      
      for (let i = 0; i < stops.length - 1; i++) {
        if (pct >= stops[i].pct && pct <= stops[i + 1].pct) {
          lower = stops[i];
          upper = stops[i + 1];
          break;
        }
      }
      
      // Handle edge cases
      if (pct <= stops[0].pct) return stops[0].color;
      if (pct >= stops[stops.length - 1].pct) return stops[stops.length - 1].color;
      
      // Calculate interpolation factor
      const range = upper.pct - lower.pct;
      const t = range > 0 ? (pct - lower.pct) / range : 0;
      
      // Interpolate RGB values
      const r = Math.round(lower.color[0] + t * (upper.color[0] - lower.color[0]));
      const g = Math.round(lower.color[1] + t * (upper.color[1] - lower.color[1]));
      const b = Math.round(lower.color[2] + t * (upper.color[2] - lower.color[2]));
      
      return [r, g, b];
    };
    
    let color;
    if (percentage <= 100) {
      color = interpolate(colorStops, percentage);
    } else {
      color = interpolate(greenStops, percentage);
    }
    
    return `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
  };

  // Get text color based on background darkness
  const getTextColor = (percentage) => {
    if (percentage === null || percentage === undefined) return '#94a3b8';
    
    // White text for dark backgrounds, dark text for light backgrounds
    if (percentage <= 25) return 'white';        // Deep red - white text
    if (percentage <= 45) return '#1e293b';      // Orange - dark text
    if (percentage <= 75) return '#1e293b';      // Yellow/yellow-green - dark text
    if (percentage <= 110) return '#1e293b';     // Green - dark text
    if (percentage <= 140) return 'white';       // Medium green - white text
    return 'white';                               // Dark greens - white text
  };

  // Format percentage
  const formatPercentage = (value) => {
    if (value === null || value === undefined) return '-';
    return `${Math.round(value)}%`;
  };

  // Format currency
  const formatCurrency = (value) => {
    if (!value) return '-';
    return `$${value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  };

  const valueLabel = type === 'revenue' ? 'Revenue' : 'Customers';

  return (
    <div className="retention-table-container">
      <h2 className="table-title">{title}</h2>
      <div className="table-wrapper">
        <table className="retention-table">
          <thead>
            <tr>
              <th className="cohort-header">ALL COHORTS</th>
              <th className="value-header">{valueLabel}</th>
              {monthHeaders.map((month, i) => (
                <th key={i} className="month-header">{month}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cohorts.map(cohort => {
              const cohortData = data[cohort];
              const startValue = type === 'revenue' 
                ? cohortData?.startingRevenue 
                : cohortData?.startingCount;
              
              return (
                <tr key={cohort}>
                  <td className="cohort-cell">{cohort}</td>
                  <td className="value-cell">
                    {type === 'revenue' ? formatCurrency(startValue) : startValue || '-'}
                  </td>
                  {monthHeaders.map((_, monthIndex) => {
                    const pct = cohortData?.percentages?.[monthIndex];
                    const hasValue = pct !== undefined && pct !== null;
                    
                    return (
                      <td 
                        key={monthIndex}
                        className="percentage-cell"
                        style={{
                          backgroundColor: hasValue ? getCellColor(pct) : 'transparent',
                          color: getTextColor(pct)
                        }}
                      >
                        {formatPercentage(pct)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            
            {/* Average Row */}
            <tr className="summary-row average-row">
              <td className="cohort-cell summary-label">Average</td>
              <td className="value-cell">-</td>
              {monthHeaders.map((_, monthIndex) => {
                const pct = average?.[monthIndex];
                const hasValue = pct !== undefined && pct !== null;
                
                return (
                  <td 
                    key={monthIndex}
                    className="percentage-cell"
                    style={{
                      backgroundColor: hasValue ? getCellColor(pct) : 'transparent',
                      color: getTextColor(pct)
                    }}
                  >
                    {formatPercentage(pct)}
                  </td>
                );
              })}
            </tr>
            
            {/* Weighted Average Row */}
            <tr className="summary-row weighted-row">
              <td className="cohort-cell summary-label">Weighted Avg</td>
              <td className="value-cell">-</td>
              {monthHeaders.map((_, monthIndex) => {
                const pct = weightedAverage?.[monthIndex];
                const hasValue = pct !== undefined && pct !== null;
                
                return (
                  <td 
                    key={monthIndex}
                    className="percentage-cell"
                    style={{
                      backgroundColor: hasValue ? getCellColor(pct) : 'transparent',
                      color: getTextColor(pct)
                    }}
                  >
                    {formatPercentage(pct)}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default RetentionTable;
