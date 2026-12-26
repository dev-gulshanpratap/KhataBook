import { formatINR, formatINRCompact, formatPaymentMode } from '../utils/format.js';

export function CashFlowChart({ data = [] }) {
  if (!data.length) {
    return (
      <div className="empty-inline">
        Monthly cash flow chart will appear once transactions are recorded.
      </div>
    );
  }

  const maxVal = Math.max(
    ...data.flatMap((d) => [Number(d.credit) || 0, Number(d.debit) || 0]),
    1
  );

  return (
    <div className="chart-wrap">
      <div className="chart-legend">
        <span className="legend-item">
          <span className="legend-dot dot-cr" /> Credit (Udhaar)
        </span>
        <span className="legend-item">
          <span className="legend-dot dot-dr" /> Debit (Jamah)
        </span>
      </div>
      <div className="bar-chart" role="img" aria-label="Monthly credit and debit cash flow">
        {data.map((item) => {
          const cr = Number(item.credit) || 0;
          const dr = Number(item.debit) || 0;
          const crPct = Math.max(cr > 0 ? 6 : 0, Math.round((cr / maxVal) * 100));
          const drPct = Math.max(dr > 0 ? 6 : 0, Math.round((dr / maxVal) * 100));
          return (
            <div className="bar-group" key={item.month}>
              <div className="bar-pair">
                <div className="bar-col" title={`${item.month} Credit: ${formatINR(cr)}`}>
                  <span className="bar-val">{cr > 0 ? formatINRCompact(cr) : ''}</span>
                  <div className="bar bar-cr" style={{ height: `${crPct}%` }} />
                </div>
                <div className="bar-col" title={`${item.month} Debit: ${formatINR(dr)}`}>
                  <span className="bar-val">{dr > 0 ? formatINRCompact(dr) : ''}</span>
                  <div className="bar bar-dr" style={{ height: `${drPct}%` }} />
                </div>
              </div>
              <div className="bar-label">{item.month}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BalanceSplitBar({ toCollect = 0, toPay = 0 }) {
  const cr = Math.max(0, Number(toCollect) || 0);
  const dr = Math.max(0, Number(toPay) || 0);
  const total = cr + dr;
  const crPct = total > 0 ? (cr / total) * 100 : 50;
  const drPct = total > 0 ? (dr / total) * 100 : 50;

  return (
    <div className="split-wrap">
      <div className="split-meta">
        <span>
          <strong className="text-green">{formatINR(cr, { decimals: true })}</strong> receivable ({total > 0 ? crPct.toFixed(0) : 0}%)
        </span>
        <span>
          <strong className="text-red">{formatINR(dr, { decimals: true })}</strong> payable ({total > 0 ? drPct.toFixed(0) : 0}%)
        </span>
      </div>
      <div className="split-track" role="img" aria-label="Receivable versus payable ratio">
        {total === 0 ? (
          <div className="split-empty" />
        ) : (
          <>
            {cr > 0 && <div className="split-fill-cr" style={{ width: `${crPct}%` }} />}
            {dr > 0 && <div className="split-fill-dr" style={{ width: `${drPct}%` }} />}
          </>
        )}
      </div>
    </div>
  );
}

export function PaymentModeBreakdown({ items = [] }) {
  if (!items.length) {
    return <div className="empty-inline">No payment mode data yet.</div>;
  }
  const grandTotal = items.reduce((sum, i) => sum + (Number(i.total) || 0), 0) || 1;

  return (
    <div className="mode-list">
      {items.map((item) => {
        const val = Number(item.total) || 0;
        const pct = Math.round((val / grandTotal) * 100);
        return (
          <div className="mode-row" key={item.mode}>
            <div className="mode-head">
              <span className="mode-name">{formatPaymentMode(item.mode)}</span>
              <span className="mode-amt tabular">
                {formatINR(val, { decimals: true })} <span className="muted">({pct}%)</span>
              </span>
            </div>
            <div className="mode-track">
              <div className="mode-fill" style={{ width: `${Math.max(pct, 3)}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
