#!/usr/bin/env node
// CredTrack — Provider Credentialing Manager for Medical Practices
// Port 3164

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3164;
const DATA_FILE = path.join(__dirname, 'data.json');

// ─── Seed Data ────────────────────────────────────────────────────────────────
const SEED = {
  practice: {
    name: 'Westside Family Medicine',
    npi: '1234567890',
    taxId: '47-1234567',
    contactName: 'Sandra Reyes, Office Manager',
    phone: '(310) 555-0192',
    address: '4400 Sepulveda Blvd, Culver City, CA 90230'
  },
  providers: [
    {
      id: 'p-001',
      name: 'Dr. Emily Chen',
      npi: '9876543210',
      specialty: 'Family Medicine',
      licenseNumber: 'G-12345',
      licenseExpiry: '2026-09-15',
      deaExpiry: '2027-03-01',
      boardCertExpiry: '2028-12-31',
      startDate: '2018-03-01',
      status: 'active'
    },
    {
      id: 'p-002',
      name: 'Dr. Marcus Webb',
      npi: '1122334455',
      specialty: 'Internal Medicine',
      licenseNumber: 'G-67890',
      licenseExpiry: '2025-12-01', // EXPIRED
      deaExpiry: '2026-06-15',
      boardCertExpiry: '2027-06-30',
      startDate: '2021-07-15',
      status: 'active'
    },
    {
      id: 'p-003',
      name: 'Dr. Priya Nair',
      npi: '5544332211',
      specialty: 'Pediatrics',
      licenseNumber: 'G-99123',
      licenseExpiry: '2026-11-30',
      deaExpiry: '2026-05-20', // expires in ~3 weeks
      boardCertExpiry: '2029-03-31',
      startDate: '2023-01-10',
      status: 'active'
    },
    {
      id: 'p-004',
      name: 'Jessica Park, NP',
      npi: '6677889900',
      specialty: 'Family Medicine NP',
      licenseNumber: 'NP-44512',
      licenseExpiry: '2027-01-31',
      deaExpiry: null,
      boardCertExpiry: '2026-07-31',
      startDate: '2024-02-01',
      status: 'active'
    }
  ],
  payers: [
    { id: 'pay-001', name: 'Anthem Blue Cross', shortName: 'Anthem', color: '#1565C0' },
    { id: 'pay-002', name: 'Aetna Health', shortName: 'Aetna', color: '#C62828' },
    { id: 'pay-003', name: 'Cigna Healthcare', shortName: 'Cigna', color: '#558B2F' },
    { id: 'pay-004', name: 'UnitedHealthcare', shortName: 'UHC', color: '#E65100' },
    { id: 'pay-005', name: 'Medicare Part B', shortName: 'Medicare', color: '#6A1B9A' },
    { id: 'pay-006', name: 'Medi-Cal (CA Medicaid)', shortName: 'Medi-Cal', color: '#00695C' }
  ],
  // credentialings[providerId][payerId]
  credentialings: {
    'p-001': {
      'pay-001': { status: 'active', effectiveDate: '2019-01-15', expiryDate: '2028-01-15', reappointmentDue: '2027-10-15', lastVerified: '2026-01-15', notes: '' },
      'pay-002': { status: 'active', effectiveDate: '2019-03-01', expiryDate: '2028-03-01', reappointmentDue: '2027-12-01', lastVerified: '2026-03-01', notes: '' },
      'pay-003': { status: 'in_progress', effectiveDate: null, expiryDate: null, reappointmentDue: null, lastVerified: null, applicationDate: '2026-02-15', notes: 'Awaiting primary source verification from CAQH' },
      'pay-004': { status: 'active', effectiveDate: '2020-05-01', expiryDate: '2026-05-20', reappointmentDue: '2026-02-20', lastVerified: '2024-12-01', notes: '' },
      'pay-005': { status: 'active', effectiveDate: '2018-04-01', expiryDate: null, reappointmentDue: null, lastVerified: '2024-01-01', notes: 'Medicare: no expiry, re-enroll if gap in billing' },
      'pay-006': { status: 'active', effectiveDate: '2019-06-01', expiryDate: '2026-06-01', reappointmentDue: '2026-03-01', lastVerified: '2024-06-01', notes: 'Reappointment 57 days overdue — submit to DHCS immediately' }
    },
    'p-002': {
      'pay-001': { status: 'suspended', effectiveDate: '2021-09-01', expiryDate: '2025-12-01', reappointmentDue: '2025-09-01', lastVerified: '2023-12-01', notes: 'LICENSE EXPIRED 12/1/2025 — Anthem suspended billing privileges. Must renew license first.' },
      'pay-002': { status: 'suspended', effectiveDate: '2021-09-01', expiryDate: '2025-12-01', reappointmentDue: '2025-09-01', lastVerified: '2023-12-01', notes: 'Suspended pending license renewal' },
      'pay-003': { status: 'not_credentialed', effectiveDate: null, expiryDate: null, reappointmentDue: null, lastVerified: null, notes: 'Never applied — add to Cigna network' },
      'pay-004': { status: 'suspended', effectiveDate: '2022-01-01', expiryDate: '2025-12-01', reappointmentDue: '2025-09-01', lastVerified: '2023-12-01', notes: 'Suspended — license expired' },
      'pay-005': { status: 'active', effectiveDate: '2021-10-01', expiryDate: null, reappointmentDue: null, lastVerified: '2024-01-01', notes: 'Medicare not affected by state license expiry — but file renewals ASAP' },
      'pay-006': { status: 'suspended', effectiveDate: '2021-10-01', expiryDate: '2025-12-01', reappointmentDue: '2025-09-01', lastVerified: '2023-12-01', notes: 'Medi-Cal suspended 12/15/2025' }
    },
    'p-003': {
      'pay-001': { status: 'active', effectiveDate: '2023-04-01', expiryDate: '2028-04-01', reappointmentDue: '2028-01-01', lastVerified: '2026-04-01', notes: '' },
      'pay-002': { status: 'active', effectiveDate: '2023-04-01', expiryDate: '2028-04-01', reappointmentDue: '2028-01-01', lastVerified: '2026-04-01', notes: '' },
      'pay-003': { status: 'in_progress', effectiveDate: null, expiryDate: null, reappointmentDue: null, lastVerified: null, applicationDate: '2026-03-10', notes: 'Cigna: submitted 3/10, awaiting committee review' },
      'pay-004': { status: 'active', effectiveDate: '2023-06-01', expiryDate: '2028-06-01', reappointmentDue: '2028-03-01', lastVerified: '2026-06-01', notes: '' },
      'pay-005': { status: 'active', effectiveDate: '2023-05-01', expiryDate: null, reappointmentDue: null, lastVerified: '2024-05-01', notes: '' },
      'pay-006': { status: 'not_credentialed', effectiveDate: null, expiryDate: null, reappointmentDue: null, lastVerified: null, notes: 'Medi-Cal: low patient volume expected, hold' }
    },
    'p-004': {
      'pay-001': { status: 'active', effectiveDate: '2024-04-01', expiryDate: '2026-05-10', reappointmentDue: '2026-02-10', lastVerified: '2024-12-01', notes: '' },
      'pay-002': { status: 'in_progress', effectiveDate: null, expiryDate: null, reappointmentDue: null, lastVerified: null, applicationDate: '2026-01-20', notes: 'Aetna: initial application 1/20, waiting on supervising physician attestation' },
      'pay-003': { status: 'not_credentialed', effectiveDate: null, expiryDate: null, reappointmentDue: null, lastVerified: null, notes: '' },
      'pay-004': { status: 'active', effectiveDate: '2024-05-01', expiryDate: '2028-05-01', reappointmentDue: '2028-02-01', lastVerified: '2024-12-01', notes: '' },
      'pay-005': { status: 'active', effectiveDate: '2024-05-01', expiryDate: null, reappointmentDue: null, lastVerified: '2024-12-01', notes: '' },
      'pay-006': { status: 'not_credentialed', effectiveDate: null, expiryDate: null, reappointmentDue: null, lastVerified: null, notes: '' }
    }
  },
  tasks: [
    { id: 'task-001', providerId: 'p-002', payerId: 'pay-001', type: 'urgent_action', title: 'Renew Dr. Webb CA medical license', dueDate: '2026-05-01', status: 'open', note: 'License expired 12/1/2025. Anthem, Aetna, UHC, Medi-Cal all suspended. Estimated daily revenue loss: $620. License renewal fee: $495 via MBC portal.' },
    { id: 'task-002', providerId: 'p-003', payerId: null, type: 'urgent_action', title: 'Renew Dr. Nair DEA registration', dueDate: '2026-05-20', status: 'open', note: 'DEA expires 5/20/2026 — 23 days away. DEA.gov online renewal: $888. Late renewal = cannot prescribe controlled substances.' },
    { id: 'task-003', providerId: 'p-001', payerId: 'pay-006', type: 'reappointment', title: 'Medi-Cal reappointment for Dr. Chen', dueDate: '2026-03-01', status: 'overdue', note: 'Reappointment was due 3/1/2026. Now 57 days overdue. Submit via DHCS portal immediately.' },
    { id: 'task-004', providerId: 'p-004', payerId: 'pay-002', type: 'follow_up', title: 'Aetna: obtain supervising MD attestation for Jessica Park NP', dueDate: '2026-05-10', status: 'open', note: 'Application stalled since 1/20. Call Aetna credentialing at (800) 353-1232 — ask for escalation. Dr. Chen must sign supervising attestation.' },
    { id: 'task-005', providerId: 'p-001', payerId: 'pay-003', type: 'follow_up', title: 'Follow up with Cigna re: Dr. Chen application', dueDate: '2026-05-05', status: 'open', note: 'Submitted 2/15, now 71 days in process. Cigna target is 60-90 days. Call credentialing dept: (800) 233-2313.' },
    { id: 'task-006', providerId: 'p-002', payerId: null, type: 'reappointment', title: 'Resubmit all payer suspensions after Webb license renewal', dueDate: '2026-05-15', status: 'blocked', note: 'Blocked on task-001. Once license renewed, submit reinstatement requests to Anthem, Aetna, UHC, Medi-Cal simultaneously.' }
  ]
};

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(SEED, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// ─── Business Logic ───────────────────────────────────────────────────────────
const TODAY = new Date('2026-04-27');

function daysDiff(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return Math.ceil((d - TODAY) / (1000 * 60 * 60 * 24));
}

function licenseStatus(provider) {
  const days = daysDiff(provider.licenseExpiry);
  if (days === null) return 'unknown';
  if (days < 0) return 'expired';
  if (days <= 30) return 'critical';
  if (days <= 90) return 'warning';
  return 'ok';
}

function deaStatus(provider) {
  if (!provider.deaExpiry) return 'na';
  const days = daysDiff(provider.deaExpiry);
  if (days < 0) return 'expired';
  if (days <= 30) return 'critical';
  if (days <= 90) return 'warning';
  return 'ok';
}

function credStatus(cred) {
  if (!cred) return 'not_credentialed';
  if (cred.status === 'suspended') return 'suspended';
  if (cred.status === 'in_progress') return 'in_progress';
  if (cred.status === 'not_credentialed') return 'not_credentialed';
  if (cred.status !== 'active') return cred.status;
  // check expiry
  if (cred.expiryDate) {
    const days = daysDiff(cred.expiryDate);
    if (days < 0) return 'expired';
    if (days <= 30) return 'expiring_soon';
  }
  // check reappointment
  if (cred.reappointmentDue) {
    const days = daysDiff(cred.reappointmentDue);
    if (days < 0) return 'reappointment_overdue';
    if (days <= 60) return 'reappointment_due';
  }
  return 'active';
}

function computeDashboard(data) {
  const { providers, payers, credentialings, tasks } = data;

  let suspendedCount = 0;
  let expiringCount = 0;
  let inProgressCount = 0;
  let activeCount = 0;
  let criticalIssues = [];

  for (const p of providers) {
    const licSt = licenseStatus(p);
    const deaSt = deaStatus(p);
    if (licSt === 'expired') {
      criticalIssues.push({ type: 'license_expired', providerId: p.id, providerName: p.name, message: `${p.name}: CA license EXPIRED ${p.licenseExpiry}` });
    } else if (licSt === 'critical') {
      criticalIssues.push({ type: 'license_expiring', providerId: p.id, providerName: p.name, message: `${p.name}: License expires in ${daysDiff(p.licenseExpiry)} days (${p.licenseExpiry})` });
    }
    if (deaSt === 'critical') {
      criticalIssues.push({ type: 'dea_expiring', providerId: p.id, providerName: p.name, message: `${p.name}: DEA expires in ${daysDiff(p.deaExpiry)} days (${p.deaExpiry})` });
    }

    const pCreds = credentialings[p.id] || {};
    for (const pay of payers) {
      const st = credStatus(pCreds[pay.id]);
      if (st === 'suspended' || st === 'expired') suspendedCount++;
      else if (st === 'expiring_soon' || st === 'reappointment_overdue' || st === 'reappointment_due') expiringCount++;
      else if (st === 'in_progress') inProgressCount++;
      else if (st === 'active') activeCount++;
    }
  }

  const openTasks = tasks.filter(t => t.status !== 'closed');
  const urgentTasks = openTasks.filter(t => t.type === 'urgent_action');
  const overdueTasks = tasks.filter(t => t.status === 'overdue');

  // Estimated monthly revenue at risk from Webb's 4 suspensions
  const revAtRisk = 'est. $18,600/mo';

  return {
    practice: data.practice,
    providerCount: providers.length,
    payerCount: payers.length,
    totalCredentialings: providers.length * payers.length,
    activeCount,
    suspendedCount,
    expiringCount,
    inProgressCount,
    criticalIssues,
    openTasks: openTasks.length,
    urgentTasks: urgentTasks.length,
    overdueTasks: overdueTasks.length,
    revAtRisk,
    alertLevel: criticalIssues.length > 0 || overdueTasks.length > 0 ? 'CRITICAL' :
                suspendedCount > 0 || urgentTasks.length > 0 ? 'HIGH' :
                expiringCount > 0 ? 'MEDIUM' : 'CLEAR'
  };
}

function computeProviderDetail(data, providerId) {
  const provider = data.providers.find(p => p.id === providerId);
  if (!provider) return null;
  const pCreds = data.credentialings[providerId] || {};
  const credsByPayer = data.payers.map(pay => ({
    payer: pay,
    cred: pCreds[pay.id] || { status: 'not_credentialed' },
    statusCode: credStatus(pCreds[pay.id])
  }));
  const tasks = data.tasks.filter(t => t.providerId === providerId);
  return {
    provider,
    licenseStatus: licenseStatus(provider),
    licenseExpiry: provider.licenseExpiry,
    licenseDaysLeft: daysDiff(provider.licenseExpiry),
    deaStatus: deaStatus(provider),
    deaDaysLeft: provider.deaExpiry ? daysDiff(provider.deaExpiry) : null,
    boardCertStatus: daysDiff(provider.boardCertExpiry) < 90 ? 'warning' : 'ok',
    boardCertDaysLeft: daysDiff(provider.boardCertExpiry),
    credsByPayer,
    tasks
  };
}

// ─── HTTP Server ──────────────────────────────────────────────────────────────
function serveStatic(res, filePath, contentType) {
  if (!fs.existsSync(filePath)) { res.writeHead(404); res.end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': contentType });
  res.end(fs.readFileSync(filePath));
}

function json(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data, null, 2));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;

  if (req.method === 'GET' && pathname === '/') return serveStatic(res, path.join(__dirname, 'public', 'index.html'), 'text/html');
  if (req.method === 'GET' && pathname === '/app') return serveStatic(res, path.join(__dirname, 'public', 'app.html'), 'text/html');
  if (req.method === 'GET' && pathname === '/style.css') return serveStatic(res, path.join(__dirname, 'public', 'style.css'), 'text/css');

  if (req.method === 'GET' && pathname === '/api/dashboard') {
    const data = loadData();
    return json(res, computeDashboard(data));
  }

  if (req.method === 'GET' && pathname === '/api/providers') {
    const data = loadData();
    const result = data.providers.map(p => ({
      ...p,
      licenseStatus: licenseStatus(p),
      licenseDaysLeft: daysDiff(p.licenseExpiry),
      deaStatus: deaStatus(p),
      deaDaysLeft: p.deaExpiry ? daysDiff(p.deaExpiry) : null
    }));
    return json(res, result);
  }

  if (req.method === 'GET' && pathname === '/api/payers') {
    const data = loadData();
    return json(res, data.payers);
  }

  if (req.method === 'GET' && pathname.startsWith('/api/provider/')) {
    const providerId = pathname.split('/')[3];
    const data = loadData();
    const detail = computeProviderDetail(data, providerId);
    if (!detail) return json(res, { error: 'Provider not found' }, 404);
    return json(res, detail);
  }

  if (req.method === 'GET' && pathname === '/api/matrix') {
    const data = loadData();
    const matrix = {};
    for (const p of data.providers) {
      matrix[p.id] = {};
      for (const pay of data.payers) {
        const cred = (data.credentialings[p.id] || {})[pay.id];
        matrix[p.id][pay.id] = credStatus(cred);
      }
    }
    return json(res, { providers: data.providers, payers: data.payers, matrix });
  }

  if (req.method === 'GET' && pathname === '/api/tasks') {
    const data = loadData();
    const tasks = data.tasks.map(t => ({
      ...t,
      provider: data.providers.find(p => p.id === t.providerId),
      payer: t.payerId ? data.payers.find(p => p.id === t.payerId) : null,
      daysUntilDue: daysDiff(t.dueDate)
    }));
    return json(res, tasks);
  }

  if (req.method === 'POST' && pathname === '/api/update-cred') {
    let body = '';
    req.on('data', d => body += d);
    req.on('end', () => {
      try {
        const { providerId, payerId, updates } = JSON.parse(body);
        const data = loadData();
        if (!data.credentialings[providerId]) data.credentialings[providerId] = {};
        const existing = data.credentialings[providerId][payerId] || {};
        data.credentialings[providerId][payerId] = { ...existing, ...updates };
        saveData(data);
        return json(res, { ok: true, cred: data.credentialings[providerId][payerId], statusCode: credStatus(data.credentialings[providerId][payerId]) });
      } catch (e) { return json(res, { error: e.message }, 400); }
    });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/close-task') {
    let body = '';
    req.on('data', d => body += d);
    req.on('end', () => {
      try {
        const { taskId } = JSON.parse(body);
        const data = loadData();
        const task = data.tasks.find(t => t.id === taskId);
        if (task) task.status = 'closed';
        saveData(data);
        return json(res, { ok: true });
      } catch (e) { return json(res, { error: e.message }, 400); }
    });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/email-template') {
    const providerId = url.searchParams.get('providerId');
    const payerId = url.searchParams.get('payerId');
    const type = url.searchParams.get('type') || 'reappointment';
    const data = loadData();
    const provider = data.providers.find(p => p.id === providerId);
    const payer = payerId ? data.payers.find(p => p.id === payerId) : null;
    if (!provider) return json(res, { error: 'Provider not found' }, 404);

    let subject, body;
    if (type === 'status_check') {
      subject = `Credentialing Status Inquiry — ${provider.name}, NPI ${provider.npi}`;
      body = `Dear ${payer ? payer.name : 'Credentialing Department'},\n\nI am writing on behalf of ${data.practice.name} to follow up on the credentialing application for ${provider.name} (NPI: ${provider.npi}, Specialty: ${provider.specialty}).\n\nOur records indicate the application was submitted and we have not yet received a decision. Could you please provide a current status update, including:\n\n1. Current stage in your review process\n2. Any outstanding items or deficiencies\n3. Estimated completion timeline\n4. Direct contact for any needed follow-up\n\nPlease respond to:\n${data.practice.contactName}\n${data.practice.phone}\n\nThank you for your assistance.\n\nSincerely,\n${data.practice.contactName}\n${data.practice.name}`;
    } else if (type === 'reinstatement') {
      subject = `Credentialing Reinstatement Request — ${provider.name}, NPI ${provider.npi}`;
      body = `Dear ${payer ? payer.name : 'Credentialing Department'},\n\nWe are writing to request reinstatement of network participation for ${provider.name} (NPI: ${provider.npi}) with ${payer ? payer.name : 'your organization'}.\n\nThe suspension was related to a temporary lapse in state licensure, which has since been resolved. We are enclosing:\n\n• Renewed California Medical License (License #${provider.licenseNumber})\n• Updated CAQH profile confirmation\n• Current DEA registration\n• Proof of malpractice insurance\n\nWe request expedited review given the impact on patient access to care. Please confirm receipt and provide your reinstatement timeline.\n\nContact:\n${data.practice.contactName}\n${data.practice.phone}\n\nSincerely,\n${data.practice.contactName}\n${data.practice.name}`;
    } else {
      subject = `Reappointment Application — ${provider.name}, NPI ${provider.npi}`;
      body = `Dear ${payer ? payer.name : 'Credentialing Department'},\n\nPlease find enclosed the reappointment application for ${provider.name} (NPI: ${provider.npi}) with ${payer ? payer.name : 'your organization'}.\n\nProvider Details:\n• Name: ${provider.name}\n• NPI: ${provider.npi}\n• Specialty: ${provider.specialty}\n• CA License: ${provider.licenseNumber} (expires ${provider.licenseExpiry})\n• Current DEA: ${provider.deaExpiry || 'N/A'}\n\nEnclosed documents:\n• Completed reappointment application\n• Current state license\n• Malpractice insurance certificate (face page)\n• Attestation statement\n• Updated CAQH profile authorization\n\nPlease confirm receipt and advise of any missing items.\n\n${data.practice.contactName}\n${data.practice.name}\n${data.practice.phone}`;
    }

    return json(res, { subject, body, provider: provider.name, payer: payer ? payer.name : 'All Payers' });
  }

  res.writeHead(404); res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`CredTrack running on http://localhost:${PORT}`);
  console.log(`Landing page: http://localhost:${PORT}/`);
  console.log(`Dashboard: http://localhost:${PORT}/app`);
});
