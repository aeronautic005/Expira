import { Platform } from 'react-native';
import { formatDisplayDate, toDateString } from '../utils/expiry';

function csvEscape(val) {
  const s = val == null ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function triggerWebDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return false;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/**
 * Exports active inventory + consumption/waste audit log as a CSV file.
 */
export async function exportReportCSV({ items = [], logs = [], settings = {} }) {
  const today = toDateString();
  const filename = `expira-report-${today}.csv`;

  const lines = [
    ['Section', 'Product', 'Brand', 'Storage Zone', 'Status / Action', 'Quantity', 'Unit', 'Date', 'Unit / Est. Value']
      .map(csvEscape)
      .join(','),
  ];

  for (const item of items) {
    lines.push(
      [
        'ACTIVE_INVENTORY',
        item.product?.name || '',
        item.product?.brand || '',
        item.location?.name || '',
        item.status,
        item.quantity,
        item.unit,
        formatDisplayDate(item.expiry_date, settings.dateFormat),
        (Number(item.unit_price) || 0).toFixed(2),
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  for (const log of logs) {
    lines.push(
      [
        'AUDIT_LOG',
        log.product?.name || '',
        log.product?.brand || '',
        '',
        log.action,
        log.quantity,
        '',
        formatDisplayDate(log.logged_at, settings.dateFormat),
        (Number(log.estimated_value) || 0).toFixed(2),
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  const csvContent = lines.join('\r\n');

  if (Platform.OS === 'web') {
    triggerWebDownload(filename, csvContent, 'text/csv;charset=utf-8;');
    return { exported: true, method: 'web_download', filename };
  }

  const FileSystem = require('expo-file-system');
  const Sharing = require('expo-sharing');
  const fileUri = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(fileUri, csvContent, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'text/csv',
      dialogTitle: 'Export Expira CSV Report',
    });
  }

  return { exported: true, method: 'native_share', filename };
}

/**
 * Generates a styled PDF report (native via expo-print + expo-sharing)
 * or opens a clean printable report window on Web.
 */
export async function exportReportPDF({
  items = [],
  logs = [],
  summary = {},
  stats = {},
  settings = {},
}) {
  const today = toDateString();
  const currency = settings.currencySymbol || '$';

  const inventoryRows = items
    .map(
      (item) => `
      <tr>
        <td><strong>${item.product?.name || ''}</strong><br/><span class="muted">${item.product?.brand || ''}</span></td>
        <td>${item.location?.name || ''}</td>
        <td>${item.quantity} ${item.unit}</td>
        <td>${formatDisplayDate(item.expiry_date, settings.dateFormat)}</td>
        <td><span class="badge ${item.status.toLowerCase()}">${item.status.replace('_', ' ')}</span></td>
      </tr>`
    )
    .join('');

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Expira Report - ${today}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #FCFBF2; color: #1C1E21; padding: 28px; }
    h1 { color: #56748C; margin: 0 0 4px 0; }
    .sub { color: #5A626A; font-size: 13px; margin-bottom: 20px; }
    .kpis { display: flex; gap: 12px; margin-bottom: 22px; }
    .kpi { flex: 1; background: #F5F2E4; border: 1px solid #E3DEC9; border-radius: 12px; padding: 14px; }
    .kpi-num { font-size: 22px; font-weight: 800; color: #56748C; }
    .kpi-label { font-size: 12px; color: #5A626A; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 10px; overflow: hidden; }
    th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #E3DEC9; font-size: 13px; }
    th { background: #E3EFF9; color: #56748C; font-weight: 700; }
    .muted { color: #8B9095; font-size: 11px; }
    .badge { padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    .expired { background: #FCE8E8; color: #C94D4D; }
    .expiring_soon { background: #FDF2DC; color: #C68624; }
    .valid { background: #E4F3EA; color: #4A8C67; }
  </style>
</head>
<body>
  <h1>Expira Inventory &amp; Waste Report</h1>
  <div class="sub">Generated on ${formatDisplayDate(today, settings.dateFormat)}</div>

  <div class="kpis">
    <div class="kpi"><div class="kpi-num">${summary.total || 0}</div><div class="kpi-label">Active Batches</div></div>
    <div class="kpi"><div class="kpi-num">${summary.expiringSoon || 0}</div><div class="kpi-label">Expiring Soon</div></div>
    <div class="kpi"><div class="kpi-num">${currency}${(stats.savedValue || 0).toFixed(2)}</div><div class="kpi-label">Value Saved</div></div>
    <div class="kpi"><div class="kpi-num">${currency}${(stats.wastedValue || 0).toFixed(2)}</div><div class="kpi-label">Value Wasted</div></div>
  </div>

  <h3>Active Inventory (${items.length})</h3>
  <table>
    <thead>
      <tr><th>Product</th><th>Location</th><th>Qty</th><th>Expiry Date</th><th>Status</th></tr>
    </thead>
    <tbody>
      ${inventoryRows || '<tr><td colspan="5">No active items.</td></tr>'}
    </tbody>
  </table>
</body>
</html>`;

  if (Platform.OS === 'web') {
    const filename = `expira-report-${today}.html`;
    if (typeof window !== 'undefined' && window.open) {
      const win = window.open('', '_blank');
      if (win) {
        win.document.write(html);
        win.document.close();
        win.focus();
        setTimeout(() => win.print(), 250);
        return { exported: true, method: 'web_print', filename };
      }
    }
    triggerWebDownload(filename, html, 'text/html;charset=utf-8;');
    return { exported: true, method: 'web_download', filename };
  }

  const Print = require('expo-print');
  const Sharing = require('expo-sharing');
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Export Expira PDF Report',
    });
  }

  return { exported: true, method: 'native_pdf', uri };
}
