import { useCallback, useEffect, useMemo, useState } from 'react';
import { downloadBackupJson, downloadSummaryCsv, getSummary } from '../api/api.js';
import { BalanceSplitBar, PaymentModeBreakdown } from '../components/Charts.jsx';
import {
  AlertIcon,
  DatabaseIcon,
  DownloadIcon,
  PrinterIcon,
  RefreshIcon,
} from '../components/Icons.jsx';
import { BRAND } from '../config/brand.js';
import { avatarColors, formatINR, initials } from '../utils/format.js';

export default function Summary({ onOpenLedger, onNotify, onApiStatus }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sortBy, setSortBy] = useState('DUE_DESC');

  const load = useCallback(async () => {
    setError('');
    try {
      const d = await getSummary();
      setData(d);
      onApiStatus?.('online');
    } catch (err) {
      setError(err.message || 'Could not load summary report.');
      onApiStatus?.('offline');
    } finally {
      setLoading(false);
    }
  }, [onApiStatus]);

  useEffect(() => {
    load();
  }, [load]);

  const sortedSheet = useMemo(() => {
    const list = [...(data?.balanceSheet || [])];
    list.sort((a, b) => {
      if (sortBy === 'DUE_DESC') return b.balance - a.balance;
      if (sortBy === 'OWE_ASC') return a.balance - b.balance;
      if (sortBy === 'VOLUME_DESC') return (b.totalCredit + b.totalDebit) - (a.totalCredit + a.totalDebit);
      return a.customer.name.localeCompare(b.customer.name);
    });
    return list;
  }, [data, sortBy]);

  const handleExportCsv = async () => {
    try {
      await downloadSummaryCsv();
      onNotify?.('Balance sheet CSV exported.', 'ok');
    } catch (err) {
      onNotify?.(err.message || 'Export failed.', 'err');
    }
  };

  const handleBackup = async () => {
    try {
      await downloadBackupJson();
      onNotify?.('Full JSON backup downloaded.', 'ok');
    } catch (err) {
      onNotify?.(err.message || 'Backup failed.', 'err');
    }
  };

  if (loading) {
    return (
      <>
        <div className="topbar"><span className="topbar-title">Summary Report</span></div>
        <div className="loading">Loading summary…</div>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <div className="topbar"><span className="topbar-title">Summary Report</span></div>
        <div className="content">
          <div className="banner-error">
            <div className="banner-msg">
              <AlertIcon size={17} />
              <span>{error || 'Could not load summary.'}</span>
            </div>
            <button type="button" className="btn btn-sm" onClick={load}>
              <RefreshIcon size={14} /> Retry
            </button>
          </div>
        </div>
      </>
    );
  }

  const net = data.netPosition ?? 0;

  return (
    <>
      <div className="topbar no-print">
        <div>
          <h1 className="topbar-title">Summary Report</h1>
          <div className="topbar-sub">
            {data.totalCustomers} customers · {data.totalTransactions} transactions
          </div>
        </div>
        <div className="topbar-actions">
          <button type="button" className="btn" onClick={handleBackup}>
            <DatabaseIcon size={15} />
            <span>JSON Backup</span>
          </button>
          <button type="button" className="btn" onClick={() => window.print()}>
            <PrinterIcon size={15} />
            <span>Print</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={handleExportCsv}>
            <DownloadIcon size={15} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="content print-statement">
        <div className="print-only-header">
          <h2>{BRAND.name} — Balance Sheet Summary</h2>
          <p>Generated on {new Date().toLocaleDateString('en-IN')}</p>
        </div>

        {/* Account Breakdown */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Customers Owing You</div>
            <div className="stat-val green tabular">{data.customersOwingYou}</div>
            <div className="stat-hint">{formatINR(data.totalToCollect, { decimals: true })} receivable</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Customers You Owe</div>
            <div className="stat-val red tabular">{data.customersYouOwe}</div>
            <div className="stat-hint">{formatINR(data.totalToPay, { decimals: true })} payable</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Settled Accounts</div>
            <div className="stat-val tabular">{data.settledAccounts}</div>
            <div className="stat-hint">₹0.00 net balance</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Net Position</div>
            <div className={`stat-val tabular ${net >= 0 ? 'green' : 'red'}`}>
              {formatINR(net, { decimals: true, signed: true })}
            </div>
            <div className="stat-hint">Overall ledger balance</div>
          </div>
        </div>

        {/* Visual Split + Payment Modes */}
        <div className="dash-grid" style={{ marginBottom: 20 }}>
          <div className="card">
            <div className="card-head">
              <span className="card-title">Receivable vs Payable</span>
            </div>
            <div className="card-body">
              <div className="summary-pair">
                <div>
                  <div className="stat-label">Total Credit Volume</div>
                  <div className="mini-val green tabular">{formatINR(data.totalCreditVolume ?? 0, { decimals: true })}</div>
                </div>
                <div>
                  <div className="stat-label">Total Debit Volume</div>
                  <div className="mini-val red tabular">{formatINR(data.totalDebitVolume ?? 0, { decimals: true })}</div>
                </div>
              </div>
              <div className="divider" />
              <BalanceSplitBar toCollect={data.totalToCollect} toPay={data.totalToPay} />
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <span className="card-title">By Payment Mode</span>
            </div>
            <div className="card-body">
              <PaymentModeBreakdown items={data.paymentModeBreakdown || []} />
            </div>
          </div>
        </div>

        {/* Balance Sheet Table */}
        <div className="card">
          <div className="card-head card-head-wrap">
            <span className="card-title">Balance Sheet — All Customers</span>
            <select
              className="form-input toolbar-select no-print"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort balance sheet"
            >
              <option value="DUE_DESC">Sort: Highest Due (CR)</option>
              <option value="OWE_ASC">Sort: Highest Payable (DR)</option>
              <option value="VOLUME_DESC">Sort: Highest Volume</option>
              <option value="NAME">Sort: Name (A–Z)</option>
            </select>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th className="text-right">Entries</th>
                  <th className="text-right">Total Credit</th>
                  <th className="text-right">Total Debit</th>
                  <th className="text-right">Net Balance</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sortedSheet.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty">No customers found.</td>
                  </tr>
                ) : (
                  sortedSheet.map((row) => {
                    const bal = row.balance;
                    const status = bal > 0 ? 'Owes You' : bal < 0 ? 'You Owe' : 'Settled';
                    const cls = bal > 0 ? 'badge-cr' : bal < 0 ? 'badge-dr' : 'badge-settled';
                    const colors = avatarColors(row.customer.name);
                    return (
                      <tr key={row.customer.id}>
                        <td>
                          <button
                            type="button"
                            className="link-row"
                            onClick={() => onOpenLedger(row.customer.id)}
                          >
                            <span className="avatar" style={{ background: colors.bg, color: colors.fg }}>
                              {initials(row.customer.name)}
                            </span>
                            <span className="cust-name">{row.customer.name}</span>
                          </button>
                        </td>
                        <td className="muted tabular">{row.customer.phone || '—'}</td>
                        <td className="text-right muted tabular">{row.transactionCount ?? 0}</td>
                        <td className="text-right text-green fw-600 tabular">
                          {formatINR(row.totalCredit, { decimals: true })}
                        </td>
                        <td className="text-right text-red fw-600 tabular">
                          {formatINR(row.totalDebit, { decimals: true })}
                        </td>
                        <td
                          className={`text-right fw-700 tabular ${
                            bal > 0 ? 'text-green' : bal < 0 ? 'text-red' : 'muted'
                          }`}
                        >
                          {bal !== 0 ? `${formatINR(bal, { decimals: true })} ${bal > 0 ? 'CR' : 'DR'}` : 'Settled'}
                        </td>
                        <td>
                          <span className={`badge ${cls}`}>{status}</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
