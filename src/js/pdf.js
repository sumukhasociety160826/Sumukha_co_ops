/**
 * Sumukha Co-Op Society - PDF Statement Generation Engine (User Requirement 2)
 * Generates print-ready formal PDF statements for any selected month or individual member.
 */

import { formatCurrency, calculateTotals, calculateLoanAnalytics, getMemberCommitment, calculateExpensesSummary, calculateOneTimeInvestment } from './calculations.js';

export function exportMonthlyStatementPDF(targetMonth, data) {
  const totals = calculateTotals(data);
  const members = data.members || [];
  const contribs = (data.contribs || []).filter(c => c.month === targetMonth);
  const loans = data.loans || [];

  let monthLabel = targetMonth;
  try {
    monthLabel = new Date(targetMonth + '-01').toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  } catch (e) {}

  const collectedThisMonth = contribs.reduce((sum, c) => sum + Number(c.amt || 0), 0);

  // Generate HTML for print/PDF
  const printableHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Sumukha Society - ${monthLabel} Statement</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111; margin: 0; padding: 24px; font-size: 13px; line-height: 1.4; }
        .statement-header { border-bottom: 2px solid #1e3a8a; padding-bottom: 14px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-start; }
        .brand-title { font-size: 22px; font-weight: 800; color: #0f172a; margin: 0; }
        .brand-sub { font-size: 13px; color: #555; margin-top: 2px; }
        .meta-box { text-align: right; font-size: 12px; color: #444; }
        .meta-box strong { font-size: 14px; color: #111; }
        .kpi-row { display: flex; gap: 12px; margin-bottom: 20px; }
        .kpi-box { flex: 1; border: 1px solid #ddd; border-top: 3px solid #1e3a8a; border-radius: 6px; padding: 10px 14px; background: #fafafa; }
        .kpi-lbl { font-size: 11px; text-transform: uppercase; color: #666; font-weight: 600; }
        .kpi-val { font-size: 18px; font-weight: 750; color: #111; margin-top: 2px; }
        h3 { font-size: 15px; margin: 18px 0 8px; color: #0f172a; border-bottom: 1px solid #eee; padding-bottom: 4px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px; }
        th, td { padding: 7px 10px; border: 1px solid #ddd; text-align: left; }
        th { background: #f1f5f9; font-weight: 700; color: #333; }
        .text-right { text-align: right; }
        .status-paid { color: #2563eb; font-weight: 600; }
        .status-due { color: #d9383a; font-weight: 600; }
        .footer-signatures { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 15px; }
        .sig-box { width: 180px; text-align: center; border-top: 1px dashed #666; padding-top: 6px; font-size: 12px; color: #444; }
        @media print {
          body { padding: 10mm; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="statement-header">
        <div>
          <h1 class="brand-title">SUMUKHA CO-OPERATIVE SOCIETY</h1>
          <div class="brand-sub">Monthly Financial Statement & Contribution Audit</div>
          <div class="brand-sub" style="font-size: 11px;">13 Members · Micro-Financing, Mutual Aid & Investments</div>
        </div>
        <div class="meta-box">
          <div>Statement Period:</div>
          <strong>${monthLabel}</strong>
          <div style="margin-top: 4px;">Generated: ${new Date().toLocaleDateString('en-IN')}</div>
        </div>
      </div>

      <div class="kpi-row">
        <div class="kpi-box">
          <div class="kpi-lbl">Month Collections</div>
          <div class="kpi-val">${formatCurrency(collectedThisMonth)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">Society Cash in Hand</div>
          <div class="kpi-val">${formatCurrency(totals.cashInHand)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">Active Loans Outstanding</div>
          <div class="kpi-val">${formatCurrency(totals.totalOutstandingLoans)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">Total Net Profit</div>
          <div class="kpi-val">${formatCurrency(totals.totalNetProfit)}</div>
        </div>
      </div>

      <h3>1. Member Contributions Audit (${monthLabel})</h3>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Member Name</th>
            <th class="text-right">Monthly Commitment</th>
            <th class="text-right">Amount Paid</th>
            <th>Payment Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${members.map((m, idx) => {
            const match = contribs.find(c => c.m === m.id);
            const commitment = getMemberCommitment(m, data.monthly);
            const paid = match ? Number(match.amt) : 0;
            const isCleared = paid >= commitment;
            return `
              <tr>
                <td>${m.id}</td>
                <td><strong>${m.name}</strong></td>
                <td class="text-right">${formatCurrency(commitment)}</td>
                <td class="text-right">${formatCurrency(paid)}</td>
                <td>${match ? match.date : '—'}</td>
                <td>${isCleared ? '<span class="status-paid">PAID ✓</span>' : (paid > 0 ? `<span class="status-due">PARTIAL (${formatCurrency(paid)})</span>` : '<span class="status-due">DUE</span>')}</td>
              </tr>
            `;
          }).join('')}
          <tr style="background: #f9f9f9; font-weight: bold;">
            <td colspan="2">TOTAL</td>
            <td class="text-right">${formatCurrency(members.reduce((s, m) => s + getMemberCommitment(m, data.monthly), 0))}</td>
            <td class="text-right">${formatCurrency(collectedThisMonth)}</td>
            <td colspan="2"></td>
          </tr>
        </tbody>
      </table>

      <h3>2. Active Loans & Month Installments</h3>
      <table>
        <thead>
          <tr>
            <th>Borrower</th>
            <th class="text-right">Principal</th>
            <th>Issue Date</th>
            <th class="text-right">Monthly EMI</th>
            <th class="text-right">Balance Due</th>
            <th>Tenure Status</th>
          </tr>
        </thead>
        <tbody>
          ${loans.map(loan => {
            const borrower = members.find(m => m.id === loan.m);
            const analytics = calculateLoanAnalytics(loan);
            return `
              <tr>
                <td><strong>${borrower ? borrower.name : 'Member #' + loan.m}</strong></td>
                <td class="text-right">${formatCurrency(analytics.principalBorrowed)}</td>
                <td>${analytics.issueDate}</td>
                <td class="text-right">${formatCurrency(analytics.currentMonthlyPaying)}</td>
                <td class="text-right">${formatCurrency(analytics.outstandingPrincipal)}</td>
                <td>${analytics.monthsPaid} / ${analytics.tenure} Months Paid</td>
              </tr>
            `;
          }).join('') || '<tr><td colspan="6" style="text-align:center; color:#777;">No active loans</td></tr>'}
        </tbody>
      </table>

      <div class="footer-signatures">
        <div class="sig-box">
          <div>Authorized Admin / President</div>
        </div>
        <div class="sig-box">
          <div>Treasurer / Secretary</div>
        </div>
        <div class="sig-box">
          <div>Society Seal</div>
        </div>
      </div>

      <div class="no-print" style="margin-top: 25px; text-align: center;">
        <button onclick="window.print()" style="padding: 10px 24px; font-size: 15px; font-weight: bold; background: #0f172a; color: #fff; border: 1px solid #d97706; border-radius: 6px; cursor: pointer;">
          🖨️ Print / Save as PDF
        </button>
      </div>
      <script>
        window.addEventListener('DOMContentLoaded', () => {
          // Auto trigger print dialogue for rapid download
          setTimeout(() => { window.print(); }, 400);
        });
      </script>
    </body>
    </html>
  `;

  openPrintWindow(printableHTML, `Sumukha_Statement_${targetMonth}`);
}

export function exportMemberStatementPDF(memberId, data) {
  const member = (data.members || []).find(m => m.id === Number(memberId));
  if (!member) return alert('Member not found');

  const totals = calculateTotals(data);
  const myContribs = (data.contribs || []).filter(c => c.m === member.id);
  const totalContributed = myContribs.reduce((s, c) => s + Number(c.amt || 0), 0);
  const mySharePct = totals.totalContributions > 0 ? (totalContributed / totals.totalContributions) * 100 : 0;
  const myProfitShare = (mySharePct / 100) * totals.totalNetProfit;

  const myLoans = (data.loans || []).filter(l => l.m === member.id);

  const printableHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Member Statement - ${member.name}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111; margin: 0; padding: 24px; font-size: 13px; line-height: 1.4; }
        .statement-header { border-bottom: 2px solid #1e3a8a; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; }
        .brand-title { font-size: 20px; font-weight: 800; color: #0f172a; margin: 0; }
        .kpi-row { display: flex; gap: 10px; margin-bottom: 16px; }
        .kpi-box { flex: 1; border: 1px solid #ddd; border-top: 3px solid #1e3a8a; border-radius: 6px; padding: 8px 12px; background: #fafafa; }
        .kpi-lbl { font-size: 11px; text-transform: uppercase; color: #666; font-weight: 600; }
        .kpi-val { font-size: 16px; font-weight: 750; color: #111; margin-top: 2px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px; }
        th, td { padding: 6px 8px; border: 1px solid #ddd; }
        th { background: #f1f5f9; font-weight: 700; }
        .text-right { text-align: right; }
      </style>
    </head>
    <body>
      <div class="statement-header">
        <div>
          <h1 class="brand-title">SUMUKHA CO-OPERATIVE SOCIETY</h1>
          <div>Member Personal Account Statement</div>
          <div style="font-size: 14px; font-weight: bold; margin-top: 4px;">${member.name} (Member #${member.id})</div>
          <div style="color: #666;">Email: ${member.email || 'N/A'} · Phone: ${member.phone || 'N/A'}</div>
        </div>
        <div style="text-align: right;">
          <div>Generated On:</div>
          <strong>${new Date().toLocaleDateString('en-IN')}</strong>
        </div>
      </div>

      <div class="kpi-row">
        <div class="kpi-box">
          <div class="kpi-lbl">Total Contributed</div>
          <div class="kpi-val">${formatCurrency(totalContributed)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">Society Equity Share</div>
          <div class="kpi-val">${mySharePct.toFixed(1)}%</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">Est. Profit / Dividend</div>
          <div class="kpi-val" style="color: #2563eb;">${formatCurrency(myProfitShare)}</div>
        </div>
      </div>

      <h3>Contribution History</h3>
      <table>
        <thead>
          <tr>
            <th>Month</th>
            <th>Payment Date</th>
            <th class="text-right">Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          ${myContribs.map(c => `
            <tr>
              <td><strong>${c.month}</strong></td>
              <td>${c.date}</td>
              <td class="text-right">${formatCurrency(c.amt)}</td>
            </tr>
          `).join('') || '<tr><td colspan="3">No contributions recorded</td></tr>'}
        </tbody>
      </table>

      ${myLoans.length > 0 ? `
        <h3>Active Loan Records & Repayment Status</h3>
        ${myLoans.map(loan => {
          const a = calculateLoanAnalytics(loan);
          return `
            <div style="border: 1px solid #ddd; padding: 12px; border-radius: 6px; margin-bottom: 12px; background: #fafafa;">
              <div style="font-weight: bold; font-size: 14px;">Loan Sanctioned: ${formatCurrency(a.principalBorrowed)} on ${a.issueDate}</div>
              <div style="color: #555; margin: 4px 0 8px;">Tenure: ${a.tenure} Months · Interest Rate: ${a.interestRatePct}%/mo · Monthly Principal: ${a.monthlyPrincipalPct}%</div>
              <div style="display: flex; gap: 14px; font-size: 12px;">
                <div><strong>Amount Paid:</strong> ${formatCurrency(a.totalPaid)}</div>
                <div><strong>Months Paid:</strong> ${a.monthsPaid} / ${a.tenure}</div>
                <div><strong>Months Remaining:</strong> ${a.monthsRemaining}</div>
                <div><strong>Outstanding Balance:</strong> ${formatCurrency(a.outstandingPrincipal)}</div>
              </div>
            </div>
          `;
        }).join('')}
      ` : ''}

      ${((data.oneTimeInvs || []).filter(oti => oti.investorId === member.id || oti.investorName === member.name)).length > 0 ? `
        <h3>One-Time Investment Deposits</h3>
        <table>
          <thead>
            <tr>
              <th>Month Invested</th>
              <th class="text-right">Principal Deposited</th>
              <th class="text-right">Interest Rate</th>
              <th class="text-right">Interest Accrued</th>
              <th class="text-right">Total Current Value</th>
            </tr>
          </thead>
          <tbody>
            ${(data.oneTimeInvs || []).filter(oti => oti.investorId === member.id || oti.investorName === member.name).map(oti => {
              const c = calculateOneTimeInvestment(oti);
              return `
                <tr>
                  <td><strong>${c.investedMonth}</strong></td>
                  <td class="text-right">${formatCurrency(c.amount)}</td>
                  <td class="text-right">${c.interestRate}%/mo</td>
                  <td class="text-right" style="color: #059669; font-weight: 600;">+${formatCurrency(c.interestEarned)}</td>
                  <td class="text-right"><strong>${formatCurrency(c.totalValue)}</strong></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      ` : ''}

      <div style="text-align: center; margin-top: 25px;">
        <button onclick="window.print()" style="padding: 10px 20px; background: #0f172a; color: #fff; border: 1px solid #d97706; border-radius: 6px; cursor: pointer;">
          🖨️ Print / Save PDF
        </button>
      </div>
      <script>
        window.addEventListener('DOMContentLoaded', () => { setTimeout(() => { window.print(); }, 400); });
      </script>
    </body>
    </html>
  `;

  openPrintWindow(printableHTML, `Member_Statement_${member.name}`);
}

export function exportExpensesStatementPDF(data) {
  const summary = calculateExpensesSummary(data);
  const expenses = data.expenses || [];
  const generatedDate = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const printableHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Friends Expense Splitter - Financial Statement</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111; margin: 0; padding: 24px; font-size: 13px; line-height: 1.4; }
        .statement-header { border-bottom: 2px solid #0284c7; padding-bottom: 14px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-start; }
        .brand-title { font-size: 22px; font-weight: 800; color: #0369a1; margin: 0; }
        .brand-sub { font-size: 13px; color: #555; margin-top: 2px; }
        .meta-box { text-align: right; font-size: 12px; color: #444; }
        .meta-box strong { font-size: 14px; color: #111; }
        .kpi-row { display: flex; gap: 12px; margin-bottom: 20px; }
        .kpi-box { flex: 1; border: 1px solid #ddd; border-top: 3px solid #0284c7; border-radius: 6px; padding: 10px 14px; background: #fafafa; }
        .kpi-lbl { font-size: 11px; text-transform: uppercase; color: #666; font-weight: 600; }
        .kpi-val { font-size: 18px; font-weight: 750; color: #111; margin-top: 2px; }
        h3 { font-size: 15px; margin: 20px 0 8px; color: #0369a1; border-bottom: 1px solid #e0f2fe; padding-bottom: 4px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px; }
        th, td { padding: 7px 10px; border: 1px solid #ddd; text-align: left; }
        th { background: #f0f9ff; font-weight: 700; color: #0369a1; }
        .text-right { text-align: right; }
        .status-gets { color: #15803d; font-weight: 700; }
        .status-owes { color: #dc2626; font-weight: 700; }
        .status-settled { color: #64748b; font-weight: 600; }
        .settle-card { background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #0284c7; padding: 8px 12px; margin-bottom: 6px; border-radius: 4px; display: flex; justify-content: space-between; align-items: center; }
        .footer-signatures { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 15px; }
        .sig-box { width: 180px; text-align: center; border-top: 1px dashed #666; padding-top: 6px; font-size: 12px; color: #444; }
        @media print {
          body { padding: 10mm; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="statement-header">
        <div>
          <h1 class="brand-title">FRIENDS EXPENSE CALCULATOR & SPLITTER</h1>
          <div class="brand-sub">Comprehensive Settlement Breakdown & Audit Statement</div>
          <div class="brand-sub" style="font-size: 11px;">Independent Friends Group Ledger · Equal & Custom Splits</div>
        </div>
        <div class="meta-box">
          <div>Report Type:</div>
          <strong>Group Settlement Summary</strong>
          <div style="margin-top: 4px;">Generated: ${generatedDate}</div>
        </div>
      </div>

      <div class="kpi-row">
        <div class="kpi-box">
          <div class="kpi-lbl">Total Group Expenses</div>
          <div class="kpi-val" style="color: #0284c7;">${formatCurrency(summary.totalExpenses)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">Total Records</div>
          <div class="kpi-val">${summary.expenseCount} entries</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">Pending Debts to Settle</div>
          <div class="kpi-val" style="color: #ea580c;">${summary.simplifiedDebts.length} Transfers</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">Active Participants</div>
          <div class="kpi-val">${summary.memberBalances.length} members</div>
        </div>
      </div>

      <h3>⚡ Simplified Debt Settlements (Minimum Cash Transfers)</h3>
      ${summary.simplifiedDebts.length === 0 ? `
        <div style="padding: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; color: #166534; font-weight: 600;">
          🎉 All group balances are fully settled! No pending debts between friends.
        </div>
      ` : `
        <div>
          ${summary.simplifiedDebts.map(d => `
            <div class="settle-card">
              <div>
                <strong>${d.fromName}</strong> (${d.fromPhone || 'No phone'}) 
                <span style="color: #dc2626; margin: 0 6px;">owes &rarr;</span> 
                <strong>${d.toName}</strong> (${d.toPhone || 'No phone'})
              </div>
              <div style="font-size: 15px; font-weight: 800; color: #0284c7;">
                ${formatCurrency(d.amount)}
              </div>
            </div>
          `).join('')}
        </div>
      `}

      <h3>👥 Individual Balance Ledger</h3>
      <table>
        <thead>
          <tr>
            <th>Friend / Member</th>
            <th>Contact Phone</th>
            <th class="text-right">Total Paid (₹)</th>
            <th class="text-right">Fair Share (₹)</th>
            <th class="text-right">Net Balance (₹)</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${summary.memberBalances.map(mb => `
            <tr>
              <td><strong>${mb.name}</strong></td>
              <td>${mb.phone || '-'}</td>
              <td class="text-right">${formatCurrency(mb.paid)}</td>
              <td class="text-right">${formatCurrency(mb.owes)}</td>
              <td class="text-right" style="font-weight: 700; ${mb.net > 0 ? 'color: #15803d;' : mb.net < 0 ? 'color: #dc2626;' : 'color: #64748b;'}">
                ${mb.net > 0 ? '+' : ''}${formatCurrency(mb.net)}
              </td>
              <td>
                <span class="${mb.net > 0 ? 'status-gets' : mb.net < 0 ? 'status-owes' : 'status-settled'}">
                  ${mb.net > 0 ? 'Gets Back' : mb.net < 0 ? 'Owes' : 'Settled'}
                </span>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <h3>🧾 Itemized Group Expense Entries</h3>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Title / Reason</th>
            <th>Category</th>
            <th>Paid By</th>
            <th>Split</th>
            <th>Recorded By</th>
            <th class="text-right">Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          ${expenses.map(e => `
            <tr>
              <td>${e.date}</td>
              <td><strong>${e.title}</strong>${e.notes ? `<br><small style="color: #666;">${e.notes}</small>` : ''}</td>
              <td>${e.category || 'General'}</td>
              <td>${e.paidByName}</td>
              <td>${e.splitType === 'equal' ? 'Equal' : 'Custom'} (${e.participants ? e.participants.length : 0})</td>
              <td><small>${e.createdBy ? e.createdBy.name : '-'}</small></td>
              <td class="text-right" style="font-weight: 700;">${formatCurrency(e.amount)}</td>
            </tr>
          `).join('') || '<tr><td colspan="7">No expenses recorded yet.</td></tr>'}
        </tbody>
      </table>

      <div style="text-align: center; margin-top: 25px;">
        <button onclick="window.print()" style="padding: 10px 22px; background: #0284c7; color: #fff; border: none; font-weight: bold; border-radius: 6px; cursor: pointer;">
          🖨️ Print / Save PDF
        </button>
      </div>
      <script>
        window.addEventListener('DOMContentLoaded', () => { setTimeout(() => { window.print(); }, 400); });
      </script>
    </body>
    </html>
  `;

  openPrintWindow(printableHTML, 'Friends_Expenses_Statement');
}

function openPrintWindow(htmlContent, title) {
  const win = window.open('', '_blank');
  if (!win) {
    alert('Please allow popups to open the PDF print dialog.');
    return;
  }
  win.document.open();
  win.document.write(htmlContent);
  win.document.close();
}
