/**
 * Safe, Read-Only Google Sheets JSON -> MySQL SQL Migration Script
 *
 * Usage:
 *   1. Export your Google Sheets data as JSON (read-only, e.g. via Apps Script getInitialData / getUsers or Sheets export)
 *      into a local file named `sheets-export.json` with keys:
 *      { companies: [], workers: [], users: [], diamonds: [], histories: [], dispatches: [] }
 *   2. Run:
 *      node backend-spring/migration-tools/sheets-to-mysql.mjs path/to/sheets-export.json > seed-divy-impex.sql
 *   3. Review `seed-divy-impex.sql` and import into `divy_impex_dev`:
 *      mysql -u root -p divy_impex_dev < seed-divy-impex.sql
 *
 * Note: Legacy PBKDF2-HMAC-SHA256 and SHA-256 password hashes from Google Sheets
 * are preserved as-is and automatically upgraded to BCrypt on each user's first login.
 */

import fs from 'node:fs';
import path from 'node:path';

const inputPath = process.argv[2];
if (!inputPath) {
  console.error('Usage: node sheets-to-mysql.mjs <path-to-sheets-export.json>');
  process.exit(1);
}

const raw = fs.readFileSync(path.resolve(inputPath), 'utf8');
const data = JSON.parse(raw);

const esc = (val) => {
  if (val === null || val === undefined) return 'NULL';
  const s = String(val).replace(/^'/, ''); // Strip Google Sheets leading-quote text prefix
  return "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
};

const dec = (val, fallback = 'NULL') => {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n.toFixed(4) : fallback;
};

const lines = [];
lines.push('-- DIVY IMPEX Safe Data Migration Script for divy_impex_dev');
lines.push('USE divy_impex_dev;');
lines.push('SET FOREIGN_KEY_CHECKS = 0;');
lines.push('');

for (const c of data.companies || []) {
  lines.push(
    `INSERT IGNORE INTO companies (id, name, code, contact_person, phone, email, status, address) VALUES (${esc(c.id)}, ${esc(c.name)}, ${esc((c.code || '').toUpperCase())}, ${esc(c.contactPerson || '')}, ${esc(c.phone || '')}, ${esc(c.email || '')}, ${esc(c.status || 'ACTIVE')}, ${esc(c.address || '')});`
  );
}

for (const w of data.workers || []) {
  lines.push(
    `INSERT IGNORE INTO workers (id, employee_id, name, department, phone, status) VALUES (${esc(w.id)}, ${esc(w.employeeId)}, ${esc(w.name)}, ${esc(w.department || 'General')}, ${esc(w.phone || '')}, ${esc(w.status || 'ACTIVE')});`
  );
}

for (const u of data.users || []) {
  if (!u.passwordHash) continue;
  lines.push(
    `INSERT IGNORE INTO users (id, username, password_hash, role, name, email, worker_id, status, created_at) VALUES (${esc(u.id)}, ${esc(u.username)}, ${esc(u.passwordHash)}, ${esc((u.role || 'worker').toLowerCase())}, ${esc(u.name)}, ${esc(u.email || '')}, ${esc(u.workerId || null)}, ${esc(u.status || 'ACTIVE')}, ${esc(u.createdAt || '')});`
  );
}

for (const d of data.diamonds || []) {
  const bc = String(d.barcode || '').replace(/^'/, '').trim().toUpperCase();
  const rc = String(d.roughCutNo || '').replace(/^'/, '').trim();
  lines.push(
    `INSERT IGNORE INTO diamonds (id, serial_no, batch_total_weight, barcode, rough_cut_no, company_id, company_code, company_name, shape, size, weight, scale_weight, target_weight, actual_weight, perotick, color, received_date, received_by, assigned_worker_id, assigned_worker_name, assigned_date, status, completed_date, completed_by, deposited_date, verified_date, verified_by, dispatched_date, challan_no, receiver_name, dispatch_remarks, remarks) VALUES (${esc(d.id)}, ${esc(d.serialNo || '')}, ${dec(d.batchTotalWeight)}, ${esc(bc)}, ${esc(rc)}, ${esc(d.companyId)}, ${esc(d.companyCode || '')}, ${esc(d.companyName || '')}, ${esc(d.shape || '')}, ${esc(d.size || d.shape || '-')}, ${dec(d.weight, '0.0000')}, ${dec(d.scaleWeight)}, ${dec(d.targetWeight)}, ${dec(d.actualWeight)}, ${esc(d.perotick || '')}, ${esc(d.color || d.diamondColor || '')}, ${esc(d.receivedDate || null)}, ${esc(d.receivedBy || '')}, ${esc(d.assignedWorkerId || null)}, ${esc(d.assignedWorkerName || null)}, ${esc(d.assignedDate || null)}, ${esc(d.status || 'RECEIVED')}, ${esc(d.completedDate || null)}, ${esc(d.completedBy || null)}, ${esc(d.depositedDate || null)}, ${esc(d.verifiedDate || null)}, ${esc(d.verifiedBy || null)}, ${esc(d.dispatchedDate || null)}, ${esc(d.challanNo || null)}, ${esc(d.receiverName || null)}, ${esc(d.dispatchRemarks || null)}, ${esc(d.remarks || '')});`
  );
}

for (const h of data.histories || []) {
  lines.push(
    `INSERT IGNORE INTO histories (id, diamond_id, barcode, action, performed_by, date, time, remarks) VALUES (${esc(h.id)}, ${esc(h.diamondId || '')}, ${esc(String(h.barcode || '').replace(/^'/, '').trim().toUpperCase())}, ${esc(h.action)}, ${esc(h.performedBy || '')}, ${esc(h.date || '')}, ${esc(h.time || '')}, ${esc(h.remarks || '')});`
  );
}

for (const dp of data.dispatches || []) {
  const snapshot = JSON.stringify(dp.diamonds || []);
  lines.push(
    `INSERT IGNORE INTO dispatches (id, challan_no, company_id, company_code, company_name, dispatch_date, dispatch_time, diamonds_count, total_original_weight, total_actual_weight, receiver_name, dispatched_by, remarks, diamonds_snapshot) VALUES (${esc(dp.id)}, ${esc(dp.challanNo)}, ${esc(dp.companyId || null)}, ${esc(dp.companyCode || '')}, ${esc(dp.companyName || '')}, ${esc(dp.dispatchDate || '')}, ${esc(dp.dispatchTime || '')}, ${Number(dp.diamondsCount || 0)}, ${dec(dp.totalOriginalWeight)}, ${dec(dp.totalActualWeight)}, ${esc(dp.receiverName || '')}, ${esc(dp.dispatchedBy || '')}, ${esc(dp.remarks || '')}, ${esc(snapshot)});`
  );
}

lines.push('');
lines.push('SET FOREIGN_KEY_CHECKS = 1;');
process.stdout.write(lines.join('\n') + '\n');
