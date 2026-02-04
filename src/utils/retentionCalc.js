/**
 * Retention Calculation Utilities
 * Calculates revenue and logo retention cohorts from subscription and invoice data
 */

/**
 * Parse date string to Date object
 */
function parseDate(dateStr) {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  return isNaN(date.getTime()) ? null : date;
}

/**
 * Parse month string like "Jan-26" or "Feb-26" to Date object
 */
function parseMonthStr(monthStr) {
  if (!monthStr) return null;
  
  // Handle format like "Jan-26", "Feb-26", etc.
  const match = monthStr.match(/^([A-Za-z]{3})-(\d{2})$/);
  if (match) {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthIndex = monthNames.findIndex(m => m.toLowerCase() === match[1].toLowerCase());
    if (monthIndex !== -1) {
      const year = 2000 + parseInt(match[2]);
      return new Date(year, monthIndex, 1);
    }
  }
  
  // Try parsing as regular date
  return parseDate(monthStr);
}

/**
 * Get month key from date (e.g., "Jan 25")
 */
function getMonthKey(date) {
  if (!date) return null;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const year = date.getFullYear().toString().slice(-2);
  return `${months[date.getMonth()]} ${year}`;
}

/**
 * Convert "Jan-26" format to "Jan 26" format
 */
function normalizeMonthKey(monthStr) {
  if (!monthStr) return null;
  // Convert "Jan-26" to "Jan 26"
  return monthStr.replace('-', ' ');
}

/**
 * Get months difference between two dates
 */
function getMonthsDiff(date1, date2) {
  return (date2.getFullYear() - date1.getFullYear()) * 12 + (date2.getMonth() - date1.getMonth());
}

/**
 * Check if a month is fully completed
 */
function isMonthCompleted(year, month) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  
  if (year < currentYear) return true;
  if (year === currentYear && month < currentMonth) return true;
  return false;
}

/**
 * Parse amount string to number
 */
function parseAmount(amountStr) {
  if (!amountStr) return 0;
  const cleaned = amountStr.toString().replace(/[$£€,\s]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/**
 * Map currency to region
 */
export function currencyToRegion(currency) {
  if (!currency) return null;
  const upperCurrency = currency.toUpperCase();
  if (upperCurrency === 'AUD') return 'Australia';
  if (upperCurrency === 'USD') return 'USA';
  if (upperCurrency === 'GBP' || upperCurrency === 'EUR') return 'Europe';
  return currency;
}

/**
 * Check if currency matches region filter
 */
export function currencyMatchesRegion(currency, regionFilter) {
  if (!regionFilter || regionFilter === 'All') return true;
  return currencyToRegion(currency) === regionFilter;
}

/**
 * Calculate retention cohorts from subscription and invoice data
 * @param {Object} data - Contains subscriptions, invoices, and column mappings
 * @param {Object} filters - Filters to apply (tier, region)
 * @returns {Object} - Revenue and logo retention data
 */
export function calculateRetention(data, filters = {}) {
  const { 
    subscriptions, 
    invoices, 
    subsColumnMapping, 
    invoiceColumnMapping 
  } = data;
  
  const { 
    customerIdCol: subsCustomerCol, 
    monthCreatedCol, 
    trialCancelCol,
    currencyCol: subsCurrencyCol,
    nicknameCol
  } = subsColumnMapping;
  
  const { 
    customerIdCol: invCustomerCol, 
    dateCol, 
    amountCol, 
    tierCol,
    currencyCol: invCurrencyCol 
  } = invoiceColumnMapping;
  
  // Step 1: Filter subscriptions - exclude trial cancels AND Pulse subscriptions
  let validSubscriptions = subscriptions.filter(sub => {
    const trialCancel = sub[trialCancelCol];
    const nickname = sub[nicknameCol];
    // Exclude if cancelled within trial OR if nickname is "Pulse"
    if (trialCancel && trialCancel.toLowerCase() === 'yes') return false;
    if (nickname && nickname.toLowerCase() === 'pulse') return false;
    return true;
  });
  
  // Step 2: Apply region filter to subscriptions
  if (filters.region && filters.region !== 'All') {
    validSubscriptions = validSubscriptions.filter(sub => 
      currencyMatchesRegion(sub[subsCurrencyCol], filters.region)
    );
  }
  
  // Step 3: Group invoices by customer ID for quick lookup
  const invoicesByCustomer = {};
  invoices.forEach(invoice => {
    const customerId = invoice[invCustomerCol];
    if (!customerId) return;
    
    if (!invoicesByCustomer[customerId]) {
      invoicesByCustomer[customerId] = [];
    }
    invoicesByCustomer[customerId].push({
      date: parseDate(invoice[dateCol]),
      amount: parseAmount(invoice[amountCol]),
      tier: invoice[tierCol],
      currency: invoice[invCurrencyCol]
    });
  });
  
  // Step 4: Apply tier filter based on invoice data
  // Get tiers for each customer from their invoices
  const customerTiers = {};
  invoices.forEach(invoice => {
    const customerId = invoice[invCustomerCol];
    const tier = invoice[tierCol];
    if (customerId && tier) {
      customerTiers[customerId] = tier;
    }
  });
  
  if (filters.tier && filters.tier !== 'All') {
    validSubscriptions = validSubscriptions.filter(sub => {
      const customerId = sub[subsCustomerCol];
      return customerTiers[customerId] === filters.tier;
    });
  }
  
  // Step 5: Create cohort entries from subscriptions
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const minCohortDate = new Date(2024, 6, 1); // July 2024
  
  const cohortEntries = [];
  
  validSubscriptions.forEach(sub => {
    const customerId = sub[subsCustomerCol];
    const monthCreated = sub[monthCreatedCol];
    
    if (!customerId || !monthCreated) return;
    
    // Normalize month key from "Jan-26" to "Jan 26"
    const cohortKey = normalizeMonthKey(monthCreated);
    if (!cohortKey) return;
    
    // Parse cohort date
    const cohortDate = parseMonthStr(monthCreated);
    if (!cohortDate) return;
    
    // Check if cohort is >= minimum date and completed
    if (cohortDate < minCohortDate) return;
    if (!isMonthCompleted(cohortDate.getFullYear(), cohortDate.getMonth())) return;
    
    // Get customer's invoices
    const customerInvoices = invoicesByCustomer[customerId] || [];
    
    cohortEntries.push({
      customerId,
      cohortKey,
      cohortDate,
      invoices: customerInvoices,
      currency: sub[subsCurrencyCol]
    });
  });
  
  // Step 6: Group by cohort
  const cohortGroups = {};
  cohortEntries.forEach(entry => {
    if (!cohortGroups[entry.cohortKey]) {
      cohortGroups[entry.cohortKey] = [];
    }
    cohortGroups[entry.cohortKey].push(entry);
  });
  
  // Sort cohort keys chronologically
  const cohortKeys = Object.keys(cohortGroups).sort((a, b) => {
    const [monthA, yearA] = a.split(' ');
    const [monthB, yearB] = b.split(' ');
    const dateA = new Date(2000 + parseInt(yearA), monthNames.indexOf(monthA));
    const dateB = new Date(2000 + parseInt(yearB), monthNames.indexOf(monthB));
    return dateA - dateB;
  });
  
  // Step 7: Calculate retention for each cohort
  const revenueRetention = {};
  const logoRetention = {};
  
  // Find the latest invoice date to determine max months
  const allInvoiceDates = invoices
    .map(inv => parseDate(inv[dateCol]))
    .filter(Boolean);
  const maxInvoiceDate = allInvoiceDates.length > 0 
    ? new Date(Math.max(...allInvoiceDates)) 
    : new Date();
  
  cohortKeys.forEach(cohortKey => {
    const cohortMembers = cohortGroups[cohortKey];
    if (!cohortMembers || cohortMembers.length === 0) return;
    
    const cohortDate = cohortMembers[0].cohortDate;
    const monthsFromCohort = getMonthsDiff(cohortDate, maxInvoiceDate) + 1;
    
    revenueRetention[cohortKey] = { months: [], startingRevenue: 0 };
    logoRetention[cohortKey] = { months: [], startingCount: cohortMembers.length };
    
    // Calculate for each month
    for (let month = 0; month < Math.min(monthsFromCohort, 13); month++) {
      const targetMonth = new Date(cohortDate);
      targetMonth.setMonth(targetMonth.getMonth() + month);
      
      // Only include completed months
      if (!isMonthCompleted(targetMonth.getFullYear(), targetMonth.getMonth())) {
        break;
      }
      
      const targetMonthKey = getMonthKey(targetMonth);
      
      let monthRevenue = 0;
      let activeCustomers = 0;
      
      cohortMembers.forEach(member => {
        // Find invoices for this customer in this month
        const monthInvoices = member.invoices.filter(inv => 
          inv.date && getMonthKey(inv.date) === targetMonthKey
        );
        
        if (monthInvoices.length > 0) {
          activeCustomers++;
          monthRevenue += monthInvoices.reduce((sum, inv) => sum + inv.amount, 0);
        }
      });
      
      if (month === 0) {
        revenueRetention[cohortKey].startingRevenue = monthRevenue;
        logoRetention[cohortKey].startingCount = activeCustomers > 0 ? activeCustomers : cohortMembers.length;
      }
      
      revenueRetention[cohortKey].months.push(monthRevenue);
      logoRetention[cohortKey].months.push(activeCustomers);
    }
  });
  
  // Step 8: Convert to percentages
  // When startFromMonth1 is true, use Month 1 as the baseline and skip Month 0
  const startFromMonth1 = filters.startFromMonth1 || false;
  const baselineIndex = startFromMonth1 ? 1 : 0;
  
  const revenuePercentages = {};
  const logoPercentages = {};
  
  // Filter cohorts that have enough data when starting from Month 1
  const validCohortKeys = startFromMonth1 
    ? cohortKeys.filter(key => (revenueRetention[key]?.months?.length || 0) > 1)
    : cohortKeys;
  
  validCohortKeys.forEach(cohortKey => {
    const months = revenueRetention[cohortKey]?.months || [];
    const logoCounts = logoRetention[cohortKey]?.months || [];
    
    // Get baseline values (Month 0 or Month 1)
    const baseRevenue = months[baselineIndex] || 0;
    const baseCount = logoCounts[baselineIndex] || 0;
    
    // When starting from Month 1, slice off Month 0 from the data
    const relevantMonths = startFromMonth1 ? months.slice(1) : months;
    const relevantCounts = startFromMonth1 ? logoCounts.slice(1) : logoCounts;
    
    revenuePercentages[cohortKey] = {
      startingRevenue: baseRevenue,
      percentages: relevantMonths.map(rev => 
        baseRevenue > 0 ? (rev / baseRevenue) * 100 : 0
      )
    };
    
    logoPercentages[cohortKey] = {
      startingCount: baseCount,
      percentages: relevantCounts.map(count => 
        baseCount > 0 ? (count / baseCount) * 100 : 0
      )
    };
  });
  
  // Step 9: Calculate averages
  const maxMonthsInData = Math.max(...Object.values(revenuePercentages).map(c => c.percentages.length), 0);
  
  const revenueAverage = [];
  const revenueWeightedAverage = [];
  const logoAverage = [];
  const logoWeightedAverage = [];
  
  for (let month = 0; month < maxMonthsInData; month++) {
    // Revenue averages
    const revValues = validCohortKeys
      .filter(key => revenuePercentages[key]?.percentages[month] !== undefined)
      .map(key => ({
        pct: revenuePercentages[key].percentages[month],
        weight: revenuePercentages[key].startingRevenue
      }));
    
    if (revValues.length > 0) {
      revenueAverage.push(revValues.reduce((sum, v) => sum + v.pct, 0) / revValues.length);
      
      const totalWeight = revValues.reduce((sum, v) => sum + v.weight, 0);
      if (totalWeight > 0) {
        revenueWeightedAverage.push(
          revValues.reduce((sum, v) => sum + v.pct * v.weight, 0) / totalWeight
        );
      } else {
        revenueWeightedAverage.push(0);
      }
    }
    
    // Logo averages
    const logoValues = validCohortKeys
      .filter(key => logoPercentages[key]?.percentages[month] !== undefined)
      .map(key => ({
        pct: logoPercentages[key].percentages[month],
        weight: logoPercentages[key].startingCount
      }));
    
    if (logoValues.length > 0) {
      logoAverage.push(logoValues.reduce((sum, v) => sum + v.pct, 0) / logoValues.length);
      
      const totalWeight = logoValues.reduce((sum, v) => sum + v.weight, 0);
      if (totalWeight > 0) {
        logoWeightedAverage.push(
          logoValues.reduce((sum, v) => sum + v.pct * v.weight, 0) / totalWeight
        );
      } else {
        logoWeightedAverage.push(0);
      }
    }
  }
  
  return {
    cohorts: validCohortKeys,
    revenue: {
      data: revenuePercentages,
      average: revenueAverage,
      weightedAverage: revenueWeightedAverage
    },
    logo: {
      data: logoPercentages,
      average: logoAverage,
      weightedAverage: logoWeightedAverage
    }
  };
}

/**
 * Get unique values for filters from both subscriptions and invoices
 */
export function getFilterOptions(subscriptions, invoices, subsColumnMapping, invoiceColumnMapping) {
  const { currencyCol: subsCurrencyCol } = subsColumnMapping;
  const { tierCol, currencyCol: invCurrencyCol } = invoiceColumnMapping;
  
  const tiers = new Set();
  const regions = new Set();
  
  // Get tiers from invoices
  invoices.forEach(invoice => {
    if (invoice[tierCol]) tiers.add(invoice[tierCol]);
  });
  
  // Get regions from subscriptions (primary) and invoices (fallback)
  subscriptions.forEach(sub => {
    if (sub[subsCurrencyCol]) {
      const region = currencyToRegion(sub[subsCurrencyCol]);
      if (region) regions.add(region);
    }
  });
  
  invoices.forEach(invoice => {
    if (invoice[invCurrencyCol]) {
      const region = currencyToRegion(invoice[invCurrencyCol]);
      if (region) regions.add(region);
    }
  });
  
  const regionOrder = ['Australia', 'USA', 'Europe'];
  const sortedRegions = Array.from(regions).sort((a, b) => {
    const idxA = regionOrder.indexOf(a);
    const idxB = regionOrder.indexOf(b);
    if (idxA === -1 && idxB === -1) return a.localeCompare(b);
    if (idxA === -1) return 1;
    if (idxB === -1) return -1;
    return idxA - idxB;
  });
  
  return {
    tiers: ['All', ...Array.from(tiers).sort()],
    regions: ['All', ...sortedRegions]
  };
}
