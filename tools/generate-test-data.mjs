import fs from 'node:fs/promises';
import { Workbook, SpreadsheetFile } from '@oai/artifact-tool';

const outputDir = 'D:/SYNAPTRA/test-data';
await fs.mkdir(outputDir, { recursive: true });

const regionNames = ['West', 'East', 'North', 'South'];
const categories = ['Electronics', 'Home', 'Apparel', 'Beauty'];
const firstNames = ['Aarav', 'Maya', 'Rohan', 'Dabi', 'Anika', 'Kabir', 'Isha', 'Vikram'];
const lastNames = ['Sharma', 'Patel', 'Rao', 'Mehta', 'Singh', 'Nair', 'Khan', 'Das'];
const isoDate = (dayOffset) => new Date(Date.UTC(2026, 0, 1 + dayOffset));

const sales = [['transaction_id', 'order_date', 'customer_id', 'product_id', 'region', 'category', 'quantity', 'unit_price', 'revenue', 'payment_method']];
for (let i = 1; i <= 120; i += 1) {
  const quantity = (i % 4) + 1;
  const unitPrice = 80 + ((i * 37) % 920);
  sales.push([`TXN-${String(i).padStart(5, '0')}`, isoDate(i % 180), `CUS-${String((i % 36) + 1).padStart(4, '0')}`, `PRD-${String((i % 24) + 1).padStart(4, '0')}`, regionNames[i % 4], categories[i % 4], quantity, unitPrice, quantity * unitPrice, i % 3 === 0 ? 'UPI' : i % 3 === 1 ? 'Card' : 'NetBanking']);
}

const customers = [['customer_id', 'full_name', 'segment', 'income_band', 'city', 'signup_date', 'tenure_months', 'credit_score', 'churn_risk']];
for (let i = 1; i <= 36; i += 1) {
  customers.push([`CUS-${String(i).padStart(4, '0')}`, `${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`, i % 3 === 0 ? 'Returning' : i % 3 === 1 ? 'New' : 'Loyal', i % 3 === 0 ? 'High' : i % 3 === 1 ? 'Medium' : 'Low', ['Mumbai', 'Pune', 'Bengaluru', 'Hyderabad'][i % 4], isoDate(-(i * 13)), 3 + (i % 42), 620 + (i % 220), Number((0.04 + (i % 9) / 100).toFixed(2))]);
}

const products = [['product_id', 'product_name', 'category', 'brand', 'unit_cost', 'list_price', 'stock_threshold']];
for (let i = 1; i <= 24; i += 1) {
  const category = categories[i % categories.length];
  products.push([`PRD-${String(i).padStart(4, '0')}`, `${category} ${['Starter', 'Plus', 'Pro', 'Max'][i % 4]} ${i}`, category, ['Nova', 'Orbit', 'Pulse', 'Vertex'][i % 4], 40 + i * 7, 90 + i * 31, 20 + (i % 6) * 5]);
}

const inventory = [['snapshot_date', 'product_id', 'warehouse', 'region', 'on_hand_units', 'reserved_units', 'reorder_point', 'stockout_risk']];
for (let i = 1; i <= 72; i += 1) {
  const onHand = 18 + ((i * 17) % 180);
  const reserved = i % 5 === 0 ? 25 : 8 + (i % 12);
  const reorderPoint = 30 + (i % 5) * 8;
  inventory.push([isoDate(i % 30), `PRD-${String((i % 24) + 1).padStart(4, '0')}`, ['WH-MUM', 'WH-BLR', 'WH-DEL'][i % 3], regionNames[i % 4], onHand, reserved, reorderPoint, onHand - reserved < reorderPoint ? 'High' : 'Normal']);
}

const loans = [['application_id', 'application_date', 'customer_id', 'loan_type', 'requested_amount', 'annual_income', 'credit_score', 'debt_to_income', 'employment_years', 'decision', 'default_risk']];
for (let i = 1; i <= 48; i += 1) {
  const creditScore = 610 + ((i * 11) % 260);
  const defaultRisk = Number((0.02 + (800 - creditScore) / 5000 + (i % 5) / 100).toFixed(3));
  loans.push([`LOAN-${String(i).padStart(5, '0')}`, isoDate(i % 120), `CUS-${String((i % 36) + 1).padStart(4, '0')}`, i % 2 ? 'Personal' : 'Home', 50000 + (i % 8) * 25000, 350000 + (i % 9) * 85000, creditScore, Number((0.18 + (i % 7) / 100).toFixed(2)), 1 + (i % 12), creditScore >= 680 ? 'Approved' : 'Review', defaultRisk]);
}

const workbook = Workbook.create();
const sheets = [
  ['Sales transactions', sales],
  ['Customer profiles', customers],
  ['Product catalog', products],
  ['Inventory snapshots', inventory],
  ['Loan applications', loans],
];

for (const [name, rows] of sheets) {
  const sheet = workbook.worksheets.add(name);
  sheet.showGridLines = false;
  const range = sheet.getRangeByIndexes(0, 0, rows.length, rows[0].length);
  range.values = rows;
  range.format.font = { name: 'Aptos', size: 10, color: '#1F2937' };
  sheet.getRangeByIndexes(0, 0, 1, rows[0].length).format = { fill: '#16324F', font: { name: 'Aptos', size: 10, bold: true, color: '#FFFFFF' } };
  sheet.getRangeByIndexes(0, 0, rows.length, rows[0].length).format.verticalAlignment = 'center';
  sheet.getRangeByIndexes(0, 0, 1, rows[0].length).format.horizontalAlignment = 'center';
  sheet.freezePanes.freezeRows(1);
  sheet.tables.add(`A1:${String.fromCharCode(64 + rows[0].length)}${rows.length}`, true, `${name.replaceAll(' ', '')}Table`);
  sheet.getUsedRange().format.autofitColumns();
  if (name === 'Sales transactions') sheet.getRange(`H2:I${rows.length}`).format.numberFormat = '$#,##0';
  if (name === 'Customer profiles') sheet.getRange(`I2:I${rows.length}`).format.numberFormat = '0.00';
  if (name === 'Loan applications') {
    sheet.getRange(`E2:F${rows.length}`).format.numberFormat = '$#,##0';
    sheet.getRange(`H2:H${rows.length}`).format.numberFormat = '0.00';
    sheet.getRange(`K2:K${rows.length}`).format.numberFormat = '0.000';
  }
}

workbook.recalculate();
const preview = await workbook.render({ sheetName: 'Sales transactions', range: 'A1:J18', scale: 1, format: 'png' });
await fs.writeFile(`${outputDir}/sales-preview.png`, new Uint8Array(await preview.arrayBuffer()));
const xlsx = await SpreadsheetFile.exportXlsx(workbook);
await xlsx.save(`${outputDir}/synaptra-test-data.xlsx`);

const fraud = [['alert_id', 'alert_date', 'customer_id', 'alert_type', 'amount', 'risk_score', 'status', 'region']];
for (let i = 1; i <= 40; i += 1) fraud.push([`ALT-${String(i).padStart(4, '0')}`, `2026-${String((i % 6) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`, `CUS-${String((i % 36) + 1).padStart(4, '0')}`, i % 2 ? 'Velocity' : 'Unusual location', 500 + (i % 12) * 175, Number((0.55 + (i % 40) / 100).toFixed(2)), i % 3 === 0 ? 'Investigating' : 'Open', regionNames[i % 4]]);
const branches = [['branch_id', 'branch_name', 'city', 'region', 'month', 'deposits', 'loans_originated', 'customer_satisfaction']];
for (let i = 1; i <= 24; i += 1) branches.push([`BR-${String((i % 8) + 1).padStart(3, '0')}`, `Northstar Branch ${(i % 8) + 1}`, ['Mumbai', 'Pune', 'Bengaluru', 'Hyderabad'][i % 4], regionNames[i % 4], `2026-${String((i % 6) + 1).padStart(2, '0')}`, 1200000 + (i % 10) * 125000, 75 + (i % 40), Number((0.72 + (i % 24) / 100).toFixed(2))]);
const csv = (rows) => rows.map((row) => row.map((cell) => { const value = cell instanceof Date ? cell.toISOString().slice(0, 10) : String(cell); return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value; }).join(',')).join('\n') + '\n';
await fs.writeFile(`${outputDir}/fraud-alerts.csv`, csv(fraud), 'utf8');
await fs.writeFile(`${outputDir}/branch-performance.csv`, csv(branches), 'utf8');
console.log(JSON.stringify({ workbook: `${outputDir}/synaptra-test-data.xlsx`, csvFiles: [`${outputDir}/fraud-alerts.csv`, `${outputDir}/branch-performance.csv`], sheets: sheets.map(([name, rows]) => ({ name, rows: rows.length - 1 })) }));
