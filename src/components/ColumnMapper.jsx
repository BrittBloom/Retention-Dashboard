import React from 'react';
import './ColumnMapper.css';

function ColumnMapper({ columns, mapping, onMappingChange, onConfirm }) {
  const fields = [
    { key: 'customerIdCol', label: 'Customer ID/Name', description: 'Column containing unique customer identifier' },
    { key: 'dateCol', label: 'Invoice Date', description: 'Column containing the invoice/transaction date' },
    { key: 'amountCol', label: 'Invoice Amount', description: 'Column containing the invoice amount/revenue' },
    { key: 'tierCol', label: 'Customer Tier', description: 'Column containing Tier 1, Tier 2, Tier 3 values' },
    { key: 'currencyCol', label: 'Currency/Region', description: 'Column containing currency for region filtering' },
  ];

  const isValid = mapping.customerIdCol && mapping.dateCol && mapping.amountCol;

  return (
    <div className="column-mapper">
      <div className="mapper-header">
        <h2>Map Your Columns</h2>
        <p>Please map your Google Sheets columns to the required fields. We've auto-detected some columns - please verify and adjust as needed.</p>
      </div>
      
      <div className="mapping-grid">
        {fields.map(field => (
          <div key={field.key} className="mapping-field">
            <label htmlFor={field.key}>
              {field.label}
              {(field.key === 'customerIdCol' || field.key === 'dateCol' || field.key === 'amountCol') && (
                <span className="required">*</span>
              )}
            </label>
            <select
              id={field.key}
              value={mapping[field.key]}
              onChange={(e) => onMappingChange(field.key, e.target.value)}
            >
              <option value="">-- Select Column --</option>
              {columns.map(col => (
                <option key={col} value={col}>{col}</option>
              ))}
            </select>
            <span className="field-description">{field.description}</span>
          </div>
        ))}
      </div>
      
      <div className="mapper-actions">
        <button 
          className="confirm-button"
          onClick={onConfirm}
          disabled={!isValid}
        >
          Confirm Mapping & View Dashboard
        </button>
        {!isValid && (
          <p className="validation-message">
            Please map at least Customer ID, Date, and Amount columns.
          </p>
        )}
      </div>
      
      {columns.length > 0 && (
        <div className="columns-preview">
          <h3>Available Columns ({columns.length})</h3>
          <div className="columns-list">
            {columns.map(col => (
              <span key={col} className="column-tag">{col}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ColumnMapper;
