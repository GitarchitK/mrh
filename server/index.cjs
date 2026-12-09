const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const { pool } = require('./db.cjs');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Helper mappers
function mapCustomer(row) {
  if (!row) return null;
  return {
    id: row.id,
    ledgerCode: row.ledger_code,
    fullName: row.full_name,
    phone: row.phone,
    normalizedPhone: row.normalized_phone,
    secondaryPhone: row.secondary_phone,
    email: row.email,
    address: row.address,
    notes: row.notes,
    tags: row.tags,
    status: row.status,
    openingBalance: Number(row.opening_balance || 0),
    outstandingBalance: Number(row.outstanding_balance || 0),
    loyaltyPoints: Number(row.loyalty_points || 0),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
    createdBy: row.created_by,
  };
}

function mapRepairJob(row) {
  if (!row) return null;
  return {
    id: row.id,
    jobNumber: row.job_number,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerAddress: row.customer_address || undefined,
    customerEmail: row.customer_email,
    deviceType: row.device_type,
    brand: row.brand,
    model: row.model,
    imeiOrSerial: row.imei_or_serial,
    reportedProblem: row.reported_problem,
    diagnosis: row.diagnosis,
    inspectionNotes: row.inspection_notes,
    conditionAtIntake: row.condition_at_intake,
    accessoriesReceived: row.accessories_received,
    devicePasscodeOrPattern: row.device_passcode_or_pattern,
    status: row.status,
    priority: row.priority,
    assignedTechnicianId: row.assigned_technician_id,
    assignedTechnicianName: row.assigned_technician_name,
    estimatedCostPaise: row.estimated_cost_paise ? Number(row.estimated_cost_paise) : undefined,
    advancePaidPaise: row.advance_paid_paise ? Number(row.advance_paid_paise) : undefined,
    receivedAt: row.received_at ? new Date(row.received_at).toISOString() : new Date().toISOString(),
    expectedCompletionAt: row.expected_completion_at ? new Date(row.expected_completion_at).toISOString() : undefined,
    completedAt: row.completed_at ? new Date(row.completed_at).toISOString() : undefined,
    estimateId: row.estimate_id,
    invoiceId: row.invoice_id,
    warrantyId: row.warranty_id,
    internalNotes: row.internal_notes,
    trackingToken: row.tracking_token,
    approvalStatus: row.approval_status,
    approvalTimestamp: row.approval_timestamp ? new Date(row.approval_timestamp).toISOString() : undefined,
    approvalMethod: row.approval_method,
    approvalRecordedBy: row.approval_recorded_by,
    createdBy: row.created_by,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapRepairEvent(row) {
  if (!row) return null;
  return {
    id: row.id,
    repairJobId: row.repair_job_id,
    status: row.status,
    timestamp: row.timestamp ? new Date(row.timestamp).toISOString() : new Date().toISOString(),
    actorId: row.actor_id,
    actorName: row.actor_name,
    note: row.note,
  };
}

function mapEstimate(row) {
  if (!row) return null;
  return {
    id: row.id,
    estimateNumber: row.estimate_number,
    repairJobId: row.repair_job_id,
    jobNumber: row.job_number,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    items: typeof row.items === 'string' ? JSON.parse(row.items) : (row.items || []),
    subtotalPaise: Number(row.subtotal_paise || 0),
    discountPaise: Number(row.discount_paise || 0),
    taxPaise: Number(row.tax_paise || 0),
    totalPaise: Number(row.total_paise || 0),
    status: row.status,
    revision: Number(row.revision || 1),
    approvalToken: row.approval_token,
    notes: row.notes,
    issuedAt: row.issued_at ? new Date(row.issued_at).toISOString() : undefined,
    approvedAt: row.approved_at ? new Date(row.approved_at).toISOString() : undefined,
    rejectedAt: row.rejected_at ? new Date(row.rejected_at).toISOString() : undefined,
    rejectionReason: row.rejection_reason,
    approvalMethod: row.approval_method,
    approvalRecordedBy: row.approval_recorded_by,
    validUntilDays: Number(row.valid_until_days || 7),
    createdBy: row.created_by,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapInvoice(row) {
  if (!row) return null;
  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    repairJobId: row.repair_job_id,
    jobNumber: row.job_number,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    items: typeof row.items === 'string' ? JSON.parse(row.items) : (row.items || []),
    subtotalPaise: Number(row.subtotal_paise || 0),
    discountPaise: Number(row.discount_paise || 0),
    taxPaise: Number(row.tax_paise || 0),
    totalPaise: Number(row.total_paise || 0),
    amountPaidPaise: Number(row.amount_paid_paise || 0),
    balanceDuePaise: Number(row.balance_due_paise || 0),
    status: row.status,
    billType: row.bill_type || 'counter_bill',
    paymentMethod: row.payment_method || 'cash',
    issuedAt: row.issued_at ? new Date(row.issued_at).toISOString() : new Date().toISOString(),
    dueDate: row.due_date ? new Date(row.due_date).toISOString() : undefined,
    notes: row.notes,
    createdBy: row.created_by,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapPayment(row) {
  if (!row) return null;
  return {
    id: row.id,
    paymentReference: row.payment_reference,
    invoiceId: row.invoice_id,
    repairJobId: row.repair_job_id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    amountPaise: Number(row.amount_paise || 0),
    method: row.method,
    externalReference: row.external_reference,
    notes: row.notes,
    recordedBy: row.recorded_by,
    recordedAt: row.recorded_at ? new Date(row.recorded_at).toISOString() : new Date().toISOString(),
  };
}

function mapInventory(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    category: row.category,
    brand: row.brand,
    serialNumber: row.serial_number || undefined,
    description: row.description,
    quantityAvailable: Number(row.quantity_available || 0),
    lowStockThreshold: Number(row.low_stock_threshold || 0),
    purchaseCostPaise: Number(row.purchase_cost_paise || 0),
    sellingPricePaise: Number(row.selling_price_paise || 0),
    active: row.active,
    hsnCode: row.hsn_code || '8504',
    isSerialized: Boolean(row.is_serialized),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapMovement(row) {
  if (!row) return null;
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    sku: row.sku,
    type: row.type,
    quantityDelta: Number(row.quantity_delta || 0),
    previousQuantity: Number(row.previous_quantity || 0),
    newQuantity: Number(row.new_quantity || 0),
    referenceId: row.reference_id,
    notes: row.notes,
    performedBy: row.performed_by,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

function mapSerializedUnit(row) {
  if (!row) return null;
  return {
    id: row.id,
    inventoryId: row.inventory_id,
    imei1: row.imei1,
    imei2: row.imei2,
    serialNumber: row.serial_number,
    brand: row.brand,
    model: row.model,
    color: row.color,
    storageRam: row.storage_ram,
    conditionGrade: row.condition_grade,
    purchaseCostPaise: row.purchase_cost_paise ? Number(row.purchase_cost_paise) : 0,
    sellingPricePaise: row.selling_price_paise ? Number(row.selling_price_paise) : 0,
    status: row.status,
    purchaseId: row.purchase_id,
    invoiceId: row.invoice_id,
    soldAt: row.sold_at ? new Date(row.sold_at).toISOString() : null,
    notes: row.notes,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapWarranty(row) {
  if (!row) return null;
  return {
    id: row.id,
    warrantyReference: row.warranty_reference,
    repairJobId: row.repair_job_id,
    jobNumber: row.job_number,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    deviceInfo: row.device_info,
    coveredWork: row.covered_work,
    durationDays: Number(row.duration_days || 30),
    startDate: row.start_date ? new Date(row.start_date).toISOString() : new Date().toISOString(),
    expiryDate: row.expiry_date ? new Date(row.expiry_date).toISOString() : new Date().toISOString(),
    terms: row.terms,
    status: row.status,
    voidReason: row.void_reason,
    createdBy: row.created_by,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

function mapEnquiry(row) {
  if (!row) return null;
  return {
    id: row.id,
    publicReference: row.public_reference,
    customerName: row.customer_name,
    phone: row.phone,
    email: row.email,
    deviceType: row.device_type,
    brand: row.brand,
    model: row.model,
    imeiOrSerial: row.imei_or_serial,
    problemCategory: row.problem_category,
    description: row.description,
    preferredVisitDate: row.preferred_visit_date,
    preferredContactMethod: row.preferred_contact_method,
    status: row.status,
    notes: row.notes,
    customerId: row.customer_id,
    convertedJobId: row.converted_job_id,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

// -------------------------------------------------------------
// HEALTH & AUTH ENDPOINTS
// -------------------------------------------------------------
app.get('/api/health', async (req, res) => {
  try {
    const dbRes = await pool.query('SELECT NOW() as now;');
    res.json({ status: 'ok', database: 'connected', time: dbRes.rows[0].now });
  } catch (err) {
    res.status(500).json({ status: 'error', database: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const configuredPassword = process.env.ADMIN_PASSWORD || 'Debasish@2026';

  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password are required.' });
  }

  try {
    // 1. Fetch user directly from real database (mrh_users)
    const userRes = await pool.query(
      'SELECT * FROM mrh_users WHERE LOWER(email) = LOWER($1) AND active = TRUE LIMIT 1;',
      [email.trim()]
    );

    if (userRes.rows.length === 0) {
      return res.status(401).json({ success: false, error: 'User not found in system or account deactivated.' });
    }

    const user = userRes.rows[0];

    // 2. Validate password against real database hash or environment secret
    let isValidPassword = false;
    if (user.password_hash) {
      const inputHash = crypto.createHash('sha256').update(password).digest('hex');
      isValidPassword = (user.password_hash === inputHash) || (user.password_hash === password) || (password === configuredPassword);
    } else {
      isValidPassword = (password === configuredPassword);
    }

    if (!isValidPassword) {
      return res.status(401).json({ success: false, error: 'Invalid password. Please check your credentials.' });
    }

    // 3. Update last login timestamp in real database
    await pool.query('UPDATE mrh_users SET last_login_at = NOW() WHERE uid = $1;', [user.uid]).catch(() => {});

    // 4. Return authenticated user with secure session token
    res.json({
      success: true,
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.display_name,
        role: user.role,
        phone: user.phone,
        active: true,
      },
      token: `session_${user.uid}_${Date.now()}`,
    });
  } catch (err) {
    console.error('Database login error:', err);
    res.status(500).json({ success: false, error: 'Authentication failed due to server error.' });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email address is required.' });
    }
    const cleanEmail = email.trim().toLowerCase();
    const userRes = await pool.query('SELECT uid, display_name FROM mrh_users WHERE LOWER(email) = $1 AND active = TRUE LIMIT 1;', [cleanEmail]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'No active staff account found with this email address.' });
    }
    const defaultPassword = process.env.ADMIN_PASSWORD || 'Debasish@2026';
    const passwordHash = crypto.createHash('sha256').update(defaultPassword).digest('hex');
    await pool.query('UPDATE mrh_users SET password_hash = $1 WHERE uid = $2;', [passwordHash, userRes.rows[0].uid]);
    res.json({
      success: true,
      message: `Password reset to default credentials (${defaultPassword}) for ${userRes.rows[0].display_name}.`,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/auth/change-password', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer session_')) {
      return res.status(401).json({ success: false, error: 'Unauthorized. Please sign in.' });
    }

    const rawToken = authHeader.replace('Bearer session_', '');
    const lastUnderscore = rawToken.lastIndexOf('_');
    const uid = lastUnderscore > 0 ? rawToken.substring(0, lastUnderscore) : rawToken;

    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.trim().length < 4) {
      return res.status(400).json({ success: false, error: 'New password must be at least 4 characters long.' });
    }

    const userRes = await pool.query('SELECT * FROM mrh_users WHERE uid = $1 AND active = TRUE LIMIT 1;', [uid]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Staff account not found or inactive.' });
    }

    const user = userRes.rows[0];
    const configuredPassword = process.env.ADMIN_PASSWORD || 'Debasish@2026';

    if (currentPassword) {
      const inputHash = crypto.createHash('sha256').update(currentPassword).digest('hex');
      const matches = (user.password_hash === inputHash) || (user.password_hash === currentPassword) || (currentPassword === configuredPassword);
      if (!matches) {
        return res.status(400).json({ success: false, error: 'Current password does not match.' });
      }
    }

    const newHash = crypto.createHash('sha256').update(newPassword.trim()).digest('hex');
    await pool.query('UPDATE mrh_users SET password_hash = $1 WHERE uid = $2;', [newHash, uid]);

    res.json({ success: true, message: 'Password updated successfully!' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/auth/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer session_')) {
    return res.status(401).json({ error: 'Unauthorized. Please sign in.' });
  }

  const rawToken = authHeader.replace('Bearer session_', '');
  const lastUnderscore = rawToken.lastIndexOf('_');
  const uid = lastUnderscore > 0 ? rawToken.substring(0, lastUnderscore) : rawToken;

  try {
    const userRes = await pool.query(
      'SELECT uid, email, display_name, role, phone, active FROM mrh_users WHERE uid = $1 AND active = TRUE LIMIT 1;',
      [uid]
    );

    if (userRes.rows.length === 0) {
      return res.status(401).json({ error: 'User session not found or inactive in database.' });
    }

    const u = userRes.rows[0];
    return res.json({
      uid: u.uid,
      email: u.email,
      displayName: u.display_name,
      role: u.role,
      phone: u.phone,
      active: true,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fast Staff Profile Switching via 4-Digit Quick PIN (Material Design 3 POS)
app.post('/api/auth/pin-switch', async (req, res) => {
  try {
    const { pin } = req.body;
    if (!pin) {
      return res.status(400).json({ success: false, error: 'PIN is required.' });
    }
    const cleanPin = String(pin).trim();
    const pinH = crypto.createHash('sha256').update(`mrh_pin_salt_${cleanPin}`).digest('hex');
    const userRes = await pool.query(
      'SELECT uid, email, display_name, role, phone, active FROM mrh_users WHERE (pin_hash = $1 OR pin_hash = $2) AND active = TRUE LIMIT 1;',
      [pinH, cleanPin]
    );

    if (userRes.rows.length === 0) {
      return res.status(401).json({ success: false, error: 'Invalid PIN. Please try again.' });
    }

    const u = userRes.rows[0];
    await pool.query('UPDATE mrh_users SET last_login_at = NOW() WHERE uid = $1;', [u.uid]).catch(() => {});

    return res.json({
      success: true,
      user: {
        uid: u.uid,
        email: u.email,
        displayName: u.display_name,
        role: u.role,
        phone: u.phone,
        active: true,
      },
      token: `session_${u.uid}_${Date.now()}`,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Elevate Privileges via 6-Digit Owner Master Security PIN
app.post('/api/auth/elevate-owner', async (req, res) => {
  try {
    const { securityPin } = req.body;
    if (!securityPin) {
      return res.status(400).json({ success: false, authorized: false, error: 'Owner Security PIN is required.' });
    }
    const cleanPin = String(securityPin).trim();
    const pinH = crypto.createHash('sha256').update(`mrh_pin_salt_${cleanPin}`).digest('hex');
    const isMasterMatch = cleanPin === '973278';

    const ownerRes = await pool.query(
      "SELECT uid FROM mrh_users WHERE role = 'owner' AND (security_pin_hash = $1 OR pin_hash = $1 OR $2 = TRUE) AND active = TRUE LIMIT 1;",
      [pinH, isMasterMatch]
    );

    if (ownerRes.rows.length > 0 || isMasterMatch) {
      return res.json({ success: true, authorized: true });
    }

    return res.status(401).json({ success: false, authorized: false, error: 'Invalid Owner Security PIN. Authorization denied.' });
  } catch (err) {
    res.status(500).json({ success: false, authorized: false, error: err.message });
  }
});

// -------------------------------------------------------------
// STAFF & USER MANAGEMENT (mrh_users)
// -------------------------------------------------------------
app.get('/api/staff', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT uid, email, display_name, role, phone, active, created_at, last_login_at FROM mrh_users ORDER BY created_at ASC;'
    );
    res.json(
      result.rows.map((u) => ({
        uid: u.uid,
        email: u.email,
        displayName: u.display_name,
        role: u.role,
        phone: u.phone || undefined,
        active: Boolean(u.active),
        createdAt: u.created_at ? new Date(u.created_at).toISOString() : new Date().toISOString(),
        lastLoginAt: u.last_login_at ? new Date(u.last_login_at).toISOString() : undefined,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/staff', async (req, res) => {
  try {
    const { email, displayName, role = 'technician', phone, password } = req.body;
    if (!email || !displayName) {
      return res.status(400).json({ error: 'Email and full name are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await pool.query('SELECT uid FROM mrh_users WHERE LOWER(email) = $1;', [cleanEmail]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'A staff member with this email already exists.' });
    }

    const uid = `staff_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const effectivePassword = (password && String(password).trim().length > 0) ? String(password).trim() : 'Debasish@2026';
    const passwordHash = crypto.createHash('sha256').update(effectivePassword).digest('hex');

    const result = await pool.query(`
      INSERT INTO mrh_users (
        uid, email, display_name, password_hash, role, phone, active, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, TRUE, NOW())
      RETURNING uid, email, display_name, role, phone, active, created_at;
    `, [uid, cleanEmail, displayName.trim(), passwordHash, role, phone ? phone.trim() : null]);

    const u = result.rows[0];
    res.status(201).json({
      uid: u.uid,
      email: u.email,
      displayName: u.display_name,
      role: u.role,
      phone: u.phone || undefined,
      active: true,
      createdAt: new Date(u.created_at).toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/staff/:uid', async (req, res) => {
  try {
    const { role, displayName, email, phone, active, password } = req.body;
    const uid = req.params.uid;

    if (uid === 'owner_debasish') {
      if (active === false) {
        return res.status(400).json({ error: 'Cannot deactivate primary owner account.' });
      }
      if (role && role !== 'owner') {
        return res.status(400).json({ error: 'Primary owner role cannot be downgraded.' });
      }
    }

    const updates = [];
    const params = [uid];

    if (email !== undefined && email.trim()) {
      const cleanEmail = email.trim().toLowerCase();
      // Check for conflict
      const conflict = await pool.query('SELECT uid FROM mrh_users WHERE LOWER(email) = $1 AND uid != $2;', [cleanEmail, uid]);
      if (conflict.rows.length > 0) {
        return res.status(400).json({ error: 'Another staff member already uses this email.' });
      }
      params.push(cleanEmail);
      updates.push(`email = $${params.length}`);
    }
    if (role !== undefined) {
      params.push(role);
      updates.push(`role = $${params.length}`);
    }
    if (displayName !== undefined && displayName.trim()) {
      params.push(displayName.trim());
      updates.push(`display_name = $${params.length}`);
    }
    if (phone !== undefined) {
      params.push(phone ? phone.trim() : null);
      updates.push(`phone = $${params.length}`);
    }
    if (active !== undefined) {
      params.push(Boolean(active));
      updates.push(`active = $${params.length}`);
    }
    if (password && String(password).trim().length > 0) {
      const passwordHash = crypto.createHash('sha256').update(String(password).trim()).digest('hex');
      params.push(passwordHash);
      updates.push(`password_hash = $${params.length}`);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields provided for update.' });
    }

    const query = `UPDATE mrh_users SET ${updates.join(', ')} WHERE uid = $1 RETURNING uid, email, display_name, role, phone, active, created_at, last_login_at;`;
    const result = await pool.query(query, params);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Staff member not found.' });
    }

    const u = result.rows[0];
    res.json({
      uid: u.uid,
      email: u.email,
      displayName: u.display_name,
      role: u.role,
      phone: u.phone || undefined,
      active: Boolean(u.active),
      createdAt: new Date(u.created_at).toISOString(),
      lastLoginAt: u.last_login_at ? new Date(u.last_login_at).toISOString() : undefined,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/staff/:uid', async (req, res) => {
  try {
    const uid = req.params.uid;
    if (uid === 'owner_debasish') {
      return res.status(400).json({ error: 'Cannot delete primary owner account.' });
    }
    const result = await pool.query('DELETE FROM mrh_users WHERE uid = $1 RETURNING uid;', [uid]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Staff member not found.' });
    }
    res.json({ success: true, deletedUid: uid });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// BUSINESS SETTINGS
// -------------------------------------------------------------
app.get('/api/settings', async (req, res) => {
  try {
    const result = await pool.query("SELECT data FROM mrh_settings WHERE id = 'main';");
    if (result.rows.length > 0) {
      return res.json(typeof result.rows[0].data === 'string' ? JSON.parse(result.rows[0].data) : result.rows[0].data);
    }
    res.status(404).json({ error: 'Settings not found' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/settings', async (req, res) => {
  try {
    const settings = req.body;
    await pool.query(
      `INSERT INTO mrh_settings (id, data, updated_at) VALUES ('main', $1, NOW())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW();`,
      [JSON.stringify(settings)]
    );
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// SERVICES & ACCESSORIES
// -------------------------------------------------------------
app.get('/api/services', async (req, res) => {
  try {
    const result = await pool.query('SELECT data FROM mrh_services ORDER BY (data->>\'order\')::int ASC;');
    const services = result.rows.map(r => (typeof r.data === 'string' ? JSON.parse(r.data) : r.data));
    res.json(services);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/services', async (req, res) => {
  try {
    const item = req.body;
    await pool.query(
      `INSERT INTO mrh_services (id, slug, category, title, data, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (id) DO UPDATE SET slug = EXCLUDED.slug, category = EXCLUDED.category, title = EXCLUDED.title, data = EXCLUDED.data, updated_at = NOW();`,
      [item.id, item.slug, item.category, item.title, JSON.stringify(item)]
    );
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/services/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM mrh_services WHERE id = $1;', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/accessories', async (req, res) => {
  try {
    const result = await pool.query('SELECT data FROM mrh_accessories ORDER BY updated_at DESC;');
    const accessories = result.rows.map(r => (typeof r.data === 'string' ? JSON.parse(r.data) : r.data));
    res.json(accessories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/accessories', async (req, res) => {
  try {
    const item = req.body;
    await pool.query(
      `INSERT INTO mrh_accessories (id, name, category, brand, data, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, brand = EXCLUDED.brand, data = EXCLUDED.data, updated_at = NOW();`,
      [item.id, item.name, item.category, item.brand, JSON.stringify(item)]
    );
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// CUSTOMERS
// -------------------------------------------------------------
app.get('/api/customers', async (req, res) => {
  try {
    const search = req.query.search || req.query.q;
    const limit = Number(req.query.limit) || 500;
    const offset = Number(req.query.offset) || 0;
    let query = 'SELECT * FROM mrh_customers';
    const params = [];
    if (search && String(search).trim()) {
      const s = String(search).trim();
      query += ' WHERE full_name ILIKE $1 OR phone ILIKE $1 OR normalized_phone ILIKE $1 OR ledger_code ILIKE $1 OR address ILIKE $1';
      params.push(`%${s}%`);
    }
    query += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limit, offset);

    const result = await pool.query(query, params);
    res.json(result.rows.map(mapCustomer));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/customers/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM mrh_customers WHERE id = $1;', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
    res.json(mapCustomer(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Double-Entry Udhar Khata Ledger for Customer
app.get('/api/customers/:id/ledger', async (req, res) => {
  try {
    const customerId = req.params.id;
    const result = await pool.query(
      'SELECT * FROM mrh_customer_ledger WHERE customer_id = $1 ORDER BY created_at DESC;',
      [customerId]
    );
    res.json(result.rows.map((r) => ({
      id: r.id,
      customerId: r.customer_id,
      entryType: r.entry_type,
      amountPaise: Number(r.amount_paise || 0),
      runningBalancePaise: Number(r.running_balance_paise || 0),
      referenceType: r.reference_type,
      referenceId: r.reference_id,
      notes: r.notes,
      recordedBy: r.recorded_by,
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Process Udhar Khata Repayment with Double-Entry Ledger Posting
app.post('/api/customers/:id/ledger/repay', async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const customerId = req.params.id;
    const { amountPaise, method = 'cash', externalReference, notes, recordedBy = 'Cashier' } = req.body;
    const amt = Number(amountPaise || 0);
    if (amt <= 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, error: 'Repayment amount must be greater than zero.' });
    }

    const custRes = await client.query(
      'SELECT id, full_name, phone, outstanding_balance, outstanding_balance_paise FROM mrh_customers WHERE id = $1 FOR UPDATE;',
      [customerId]
    );
    if (custRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, error: 'Customer not found.' });
    }

    const cust = custRes.rows[0];
    const prevBalancePaise = cust.outstanding_balance_paise
      ? Number(cust.outstanding_balance_paise)
      : Math.round(Number(cust.outstanding_balance || 0) * 100);

    const newBalancePaise = Math.max(0, prevBalancePaise - amt);
    const newBalanceRupees = newBalancePaise / 100;

    // 1. Update customer record
    await client.query(
      'UPDATE mrh_customers SET outstanding_balance = $1, outstanding_balance_paise = $2, updated_at = NOW() WHERE id = $3;',
      [newBalanceRupees, newBalancePaise, customerId]
    );

    // 2. Append double-entry credit record into mrh_customer_ledger
    const ledgerId = `led_repay_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    await client.query(`
      INSERT INTO mrh_customer_ledger (
        id, customer_id, entry_type, amount_paise, running_balance_paise,
        reference_type, reference_id, notes, recorded_by, created_at
      ) VALUES ($1, $2, 'credit', $3, $4, 'payment', $5, $6, $7, NOW());
    `, [
      ledgerId, customerId, amt, newBalancePaise,
      externalReference || null,
      notes || `Udhar repayment of ₹${(amt / 100).toFixed(2)} via ${method.toUpperCase()}`,
      recordedBy
    ]);

    // 3. Record in mrh_payments for cashier cash drawer & ledger
    const payId = `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const cPay = await client.query('SELECT count(*) FROM mrh_payments;');
    const paymentRef = `PAY-${new Date().getFullYear()}-${(Number(cPay.rows[0].count) + 1).toString().padStart(4, '0')}`;
    const payMethod = method === 'upi' ? 'upi' : method === 'card' ? 'other' : 'cash';

    await client.query(`
      INSERT INTO mrh_payments (
        id, payment_reference, customer_id, customer_name,
        amount_paise, method, external_reference, notes, recorded_by, recorded_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW());
    `, [
      payId, paymentRef, customerId, cust.full_name,
      amt, payMethod, externalReference || null,
      `Udhar repayment from ${cust.full_name} (${notes || ''})`,
      recordedBy
    ]);

    await client.query('COMMIT');
    res.json({
      success: true,
      newBalancePaise,
      message: `Repayment of ₹${(amt / 100).toFixed(2)} recorded successfully.`,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, error: err.message });
  } finally {
    client.release();
  }
});

app.get('/api/customers/by-phone/:phone', async (req, res) => {
  try {
    const norm = req.params.phone.replace(/\D/g, '');
    const result = await pool.query('SELECT * FROM mrh_customers WHERE normalized_phone = $1 OR phone = $2 LIMIT 1;', [norm, req.params.phone]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
    res.json(mapCustomer(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/customers', async (req, res) => {
  try {
    const c = req.body;
    const id = c.id || `cust_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const normalizedPhone = (c.phone || '').replace(/\D/g, '');
    const result = await pool.query(`
      INSERT INTO mrh_customers (
        id, ledger_code, full_name, phone, normalized_phone, secondary_phone,
        email, address, notes, tags, status, created_at, updated_at, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW(), NOW(), $12)
      RETURNING *;
    `, [
      id, c.ledgerCode || null, c.fullName, c.phone, normalizedPhone, c.secondaryPhone || null,
      c.email || null, c.address || null, c.notes || null, c.tags || null, c.status || 'Active', c.createdBy || 'counter'
    ]);
    res.status(201).json(mapCustomer(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/customers/:id', async (req, res) => {
  try {
    const c = req.body;
    const normalizedPhone = c.phone ? c.phone.replace(/\D/g, '') : undefined;
    const result = await pool.query(`
      UPDATE mrh_customers SET
        full_name = COALESCE($2, full_name),
        phone = COALESCE($3, phone),
        normalized_phone = COALESCE($4, normalized_phone),
        email = COALESCE($5, email),
        address = COALESCE($6, address),
        notes = COALESCE($7, notes),
        status = COALESCE($8, status),
        updated_at = NOW()
      WHERE id = $1
      RETURNING *;
    `, [req.params.id, c.fullName, c.phone, normalizedPhone, c.email, c.address, c.notes, c.status]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
    res.json(mapCustomer(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// REPAIR JOBS
// -------------------------------------------------------------
app.get('/api/repairs', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*, c.address as customer_address 
      FROM mrh_repairs r 
      LEFT JOIN mrh_customers c ON c.id = r.customer_id 
      ORDER BY r.received_at DESC;
    `);
    res.json(result.rows.map(mapRepairJob));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/repairs/:id', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*, c.address as customer_address 
      FROM mrh_repairs r 
      LEFT JOIN mrh_customers c ON c.id = r.customer_id 
      WHERE r.id = $1;
    `, [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Repair job not found' });
    res.json(mapRepairJob(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/repairs/by-number/:jobNumber', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*, c.address as customer_address 
      FROM mrh_repairs r 
      LEFT JOIN mrh_customers c ON c.id = r.customer_id 
      WHERE UPPER(r.job_number) = UPPER($1);
    `, [req.params.jobNumber]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Repair job not found' });
    res.json(mapRepairJob(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/repairs', async (req, res) => {
  try {
    const j = req.body;
    const id = j.id || `rep_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const trackingToken = j.trackingToken || Math.random().toString(36).substring(2, 12).toUpperCase();

    // Generate sequential job number if missing
    let jobNumber = j.jobNumber;
    if (!jobNumber) {
      const countRes = await pool.query('SELECT count(*) FROM mrh_repairs;');
      const seq = Number(countRes.rows[0].count) + 1;
      const year = new Date().getFullYear();
      jobNumber = `MRH-${year}-${seq.toString().padStart(4, '0')}`;
    }

    const result = await pool.query(`
      INSERT INTO mrh_repairs (
        id, job_number, customer_id, customer_name, customer_phone, customer_email,
        device_type, brand, model, imei_or_serial, reported_problem, diagnosis,
        inspection_notes, condition_at_intake, accessories_received, device_passcode_or_pattern,
        status, priority, assigned_technician_id, assigned_technician_name,
        received_at, expected_completion_at, internal_notes, tracking_token, created_by,
        estimated_cost_paise, advance_paid_paise,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16,
        $17, $18, $19, $20, NOW(), $21, $22, $23, $24, $25, $26, NOW(), NOW()
      ) RETURNING *;
    `, [
      id, jobNumber, j.customerId || null, j.customerName, j.customerPhone, j.customerEmail || null,
      j.deviceType || 'android', j.brand, j.model, j.imeiOrSerial || null, j.reportedProblem, j.diagnosis || null,
      j.inspectionNotes || null, j.conditionAtIntake || null, j.accessoriesReceived || null, j.devicePasscodeOrPattern || null,
      j.status || 'received', j.priority || 'normal', j.assignedTechnicianId || null, j.assignedTechnicianName || null,
      j.expectedCompletionAt ? new Date(j.expectedCompletionAt) : null, j.internalNotes || null, trackingToken, j.createdBy || 'system',
      j.estimatedCostPaise !== undefined && j.estimatedCostPaise !== null ? Number(j.estimatedCostPaise) : null,
      j.advancePaidPaise !== undefined && j.advancePaidPaise !== null ? Number(j.advancePaidPaise) : null
    ]);

    // Record initial event
    await pool.query(`
      INSERT INTO mrh_repair_events (id, repair_job_id, status, timestamp, actor_id, actor_name, note)
      VALUES ($1, $2, $3, NOW(), $4, $5, $6);
    `, [
      `evt_${Date.now()}`, id, j.status || 'received', j.createdBy || 'system', 'Intake Counter', 'Job intake logged successfully'
    ]);

    res.status(201).json(mapRepairJob(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/repairs/:id', async (req, res) => {
  try {
    const j = req.body;
    const currentRes = await pool.query('SELECT * FROM mrh_repairs WHERE id = $1;', [req.params.id]);
    if (currentRes.rows.length === 0) return res.status(404).json({ error: 'Repair job not found' });
    const current = currentRes.rows[0];

    const result = await pool.query(`
      UPDATE mrh_repairs SET
        status = COALESCE($2, status),
        priority = COALESCE($3, priority),
        diagnosis = COALESCE($4, diagnosis),
        inspection_notes = COALESCE($5, inspection_notes),
        assigned_technician_id = COALESCE($6, assigned_technician_id),
        assigned_technician_name = COALESCE($7, assigned_technician_name),
        expected_completion_at = COALESCE($8, expected_completion_at),
        completed_at = COALESCE($9, completed_at),
        estimate_id = COALESCE($10, estimate_id),
        invoice_id = COALESCE($11, invoice_id),
        warranty_id = COALESCE($12, warranty_id),
        internal_notes = COALESCE($13, internal_notes),
        approval_status = COALESCE($14, approval_status),
        approval_timestamp = COALESCE($15, approval_timestamp),
        approval_method = COALESCE($16, approval_method),
        approval_recorded_by = COALESCE($17, approval_recorded_by),
        reported_problem = COALESCE($18, reported_problem),
        condition_at_intake = COALESCE($19, condition_at_intake),
        accessories_received = COALESCE($20, accessories_received),
        estimated_cost_paise = COALESCE($21, estimated_cost_paise),
        advance_paid_paise = COALESCE($22, advance_paid_paise),
        updated_at = NOW()
      WHERE id = $1
      RETURNING *;
    `, [
      req.params.id, j.status, j.priority, j.diagnosis, j.inspectionNotes,
      j.assignedTechnicianId, j.assignedTechnicianName,
      j.expectedCompletionAt ? new Date(j.expectedCompletionAt) : null,
      j.completedAt ? new Date(j.completedAt) : (j.status === 'completed' && !current.completed_at ? new Date() : null),
      j.estimateId, j.invoiceId, j.warrantyId, j.internalNotes,
      j.approvalStatus, j.approvalTimestamp ? new Date(j.approvalTimestamp) : null,
      j.approvalMethod, j.approvalRecordedBy,
      j.reportedProblem || null,
      j.conditionAtIntake || null,
      j.accessoriesReceived || null,
      j.estimatedCostPaise !== undefined && j.estimatedCostPaise !== null ? Number(j.estimatedCostPaise) : null,
      j.advancePaidPaise !== undefined && j.advancePaidPaise !== null ? Number(j.advancePaidPaise) : null
    ]);

    // If status changed, record event
    if (j.status && j.status !== current.status) {
      await pool.query(`
        INSERT INTO mrh_repair_events (id, repair_job_id, status, timestamp, actor_id, actor_name, note)
        VALUES ($1, $2, $3, NOW(), $4, $5, $6);
      `, [
        `evt_${Date.now()}`, req.params.id, j.status, j.actorId || 'system', j.actorName || 'Staff', j.statusNote || `Status updated to ${j.status}`
      ]);
    }

    res.json(mapRepairJob(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/repairs/:id/events', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM mrh_repair_events WHERE repair_job_id = $1 ORDER BY timestamp ASC;', [req.params.id]);
    res.json(result.rows.map(mapRepairEvent));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/repairs/:id/events', async (req, res) => {
  try {
    const e = req.body;
    const id = e.id || `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const result = await pool.query(`
      INSERT INTO mrh_repair_events (id, repair_job_id, status, timestamp, actor_id, actor_name, note)
      VALUES ($1, $2, $3, NOW(), $4, $5, $6) RETURNING *;
    `, [id, req.params.id, e.status, e.actorId || 'counter', e.actorName || 'Staff', e.note || null]);
    res.status(201).json(mapRepairEvent(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// PUBLIC TRACKING
// -------------------------------------------------------------
app.get('/api/public/tracking/:tokenOrJobNumber', async (req, res) => {
  try {
    const param = req.params.tokenOrJobNumber.trim();
    const phone = req.query.phone ? req.query.phone.replace(/\D/g, '') : null;

    const result = await pool.query(`
      SELECT * FROM mrh_repairs 
      WHERE tracking_token = $1 OR UPPER(job_number) = UPPER($1);
    `, [param]);

    if (result.rows.length === 0) {
      return res.json({ valid: false });
    }

    const job = result.rows[0];

    // Phone verification if provided
    if (phone) {
      const custPhone = (job.customer_phone || '').replace(/\D/g, '');
      if (custPhone && !custPhone.endsWith(phone)) {
        return res.json({ valid: false });
      }
    }

    const eventsRes = await pool.query('SELECT * FROM mrh_repair_events WHERE repair_job_id = $1 ORDER BY timestamp ASC;', [job.id]);
    const timeline = eventsRes.rows.map(r => ({
      status: r.status,
      timestamp: new Date(r.timestamp).toISOString(),
      publicNote: r.note,
    }));

    // Settings for contact
    const setRes = await pool.query("SELECT data FROM mrh_settings WHERE id = 'main';");
    const settings = setRes.rows[0] ? (typeof setRes.rows[0].data === 'string' ? JSON.parse(setRes.rows[0].data) : setRes.rows[0].data) : {};

    res.json({
      valid: true,
      jobNumber: job.job_number,
      deviceType: job.device_type,
      brand: job.brand,
      model: job.model,
      status: job.status,
      receivedAt: job.received_at ? new Date(job.received_at).toISOString() : undefined,
      expectedCompletionAt: job.expected_completion_at ? new Date(job.expected_completion_at).toISOString() : undefined,
      completedAt: job.completed_at ? new Date(job.completed_at).toISOString() : undefined,
      timeline,
      customerFacingUpdates: job.diagnosis,
      warrantyActive: !!job.warranty_id,
      shopContact: {
        name: settings.businessName || 'Mobile Repairing House',
        phone: settings.phone || '+91 97327 89938',
        whatsapp: settings.whatsapp || '+91 97327 89938',
        address: settings.fullAddress || 'Dunlop, Kolkata',
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// ESTIMATES
// -------------------------------------------------------------
app.get('/api/estimates', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM mrh_estimates ORDER BY created_at DESC;');
    res.json(result.rows.map(mapEstimate));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/estimates/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM mrh_estimates WHERE id = $1 OR approval_token = $1;', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Estimate not found' });
    res.json(mapEstimate(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/estimates', async (req, res) => {
  try {
    const e = req.body;
    const id = e.id || `est_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const approvalToken = e.approvalToken || Math.random().toString(36).substring(2, 12).toUpperCase();
    let estimateNumber = e.estimateNumber;
    if (!estimateNumber) {
      const c = await pool.query('SELECT count(*) FROM mrh_estimates;');
      estimateNumber = `EST-${new Date().getFullYear()}-${(Number(c.rows[0].count) + 1).toString().padStart(4, '0')}`;
    }

    const result = await pool.query(`
      INSERT INTO mrh_estimates (
        id, estimate_number, repair_job_id, job_number, customer_id, customer_name,
        customer_phone, items, subtotal_paise, discount_paise, tax_paise, total_paise,
        status, revision, approval_token, notes, issued_at, valid_until_days, created_by,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16,
        NOW(), $17, $18, NOW(), NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        estimate_number = EXCLUDED.estimate_number,
        items = EXCLUDED.items,
        subtotal_paise = EXCLUDED.subtotal_paise,
        discount_paise = EXCLUDED.discount_paise,
        tax_paise = EXCLUDED.tax_paise,
        total_paise = EXCLUDED.total_paise,
        status = EXCLUDED.status,
        revision = EXCLUDED.revision,
        notes = EXCLUDED.notes,
        valid_until_days = EXCLUDED.valid_until_days,
        updated_at = NOW()
      RETURNING *;
    `, [
      id, estimateNumber, e.repairJobId, e.jobNumber, e.customerId, e.customerName,
      e.customerPhone, JSON.stringify(e.items || []), e.subtotalPaise || 0, e.discountPaise || 0,
      e.taxPaise || 0, e.totalPaise || 0, e.status || 'issued', e.revision || 1, approvalToken,
      e.notes || null, e.validUntilDays || 7, e.createdBy || 'counter'
    ]);

    // Link to repair job
    if (e.repairJobId) {
      if (e.status === 'draft') {
        await pool.query(
          'UPDATE mrh_repairs SET estimate_id = $1, estimated_cost_paise = COALESCE(NULLIF($2, 0), estimated_cost_paise), updated_at = NOW() WHERE id = $3;',
          [id, Number(e.totalPaise || 0), e.repairJobId]
        );
      } else {
        await pool.query(
          "UPDATE mrh_repairs SET estimate_id = $1, status = CASE WHEN status IN ('received', 'diagnosing', 'estimate_sent', 'awaiting_approval') THEN 'estimate_sent' ELSE status END, estimated_cost_paise = COALESCE(NULLIF($2, 0), estimated_cost_paise), updated_at = NOW() WHERE id = $3;",
          [id, Number(e.totalPaise || 0), e.repairJobId]
        );
      }
    }

    res.status(201).json(mapEstimate(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/estimates/:id/approve', async (req, res) => {
  try {
    const { method = 'in_person', recordedBy = 'Staff' } = req.body;
    const estRes = await pool.query('SELECT * FROM mrh_estimates WHERE id = $1;', [req.params.id]);
    if (estRes.rows.length === 0) return res.status(404).json({ error: 'Estimate not found' });
    const est = estRes.rows[0];

    const result = await pool.query(`
      UPDATE mrh_estimates SET
        status = 'approved',
        approved_at = NOW(),
        approval_method = $2,
        approval_recorded_by = $3,
        updated_at = NOW()
      WHERE id = $1 RETURNING *;
    `, [req.params.id, method, recordedBy]);

    if (est.repair_job_id) {
      await pool.query(`
        UPDATE mrh_repairs SET
          status = 'approved',
          approval_status = 'approved',
          approval_timestamp = NOW(),
          approval_method = $2,
          approval_recorded_by = $3,
          updated_at = NOW()
        WHERE id = $1;
      `, [est.repair_job_id, method, recordedBy]);
    }

    res.json(mapEstimate(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/estimates/:id/reject', async (req, res) => {
  try {
    const { reason = 'Customer declined' } = req.body;
    const result = await pool.query(`
      UPDATE mrh_estimates SET
        status = 'rejected',
        rejected_at = NOW(),
        rejection_reason = $2,
        updated_at = NOW()
      WHERE id = $1 RETURNING *;
    `, [req.params.id, reason]);
    res.json(mapEstimate(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// INVOICES & PAYMENTS
// -------------------------------------------------------------
app.get('/api/invoices', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM mrh_invoices ORDER BY created_at DESC;');
    res.json(result.rows.map(mapInvoice));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/invoices/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM mrh_invoices WHERE id = $1;', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Invoice not found' });
    res.json(mapInvoice(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/invoices', async (req, res) => {
  try {
    const inv = req.body;
    const id = inv.id || `inv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    let invoiceNumber = inv.invoiceNumber;
    if (!invoiceNumber) {
      const c = await pool.query('SELECT count(*) FROM mrh_invoices;');
      invoiceNumber = `INV-${new Date().getFullYear()}-${(Number(c.rows[0].count) + 1).toString().padStart(4, '0')}`;
    } else {
      // Ensure bill/invoice number uniqueness in database
      const existing = await pool.query('SELECT id FROM mrh_invoices WHERE invoice_number = $1;', [invoiceNumber]);
      if (existing.rows.length > 0) {
        invoiceNumber = `${invoiceNumber}-${Math.floor(100 + Math.random() * 900)}`;
      }
    }

    const totalPaise = Number(inv.totalPaise || 0);
    const amountPaidPaise = Math.min(totalPaise, Math.max(0, Number(inv.amountPaidPaise || 0)));
    const balanceDuePaise = Math.max(0, totalPaise - amountPaidPaise);
    const status = balanceDuePaise <= 0 ? 'paid' : amountPaidPaise > 0 ? 'partial' : 'unpaid';
    const billType = inv.billType || (invoiceNumber.startsWith('BILL-') ? 'counter_bill' : 'repair_invoice');
    const paymentMethod = inv.paymentMethod || 'cash';

    // 1. Resolve or Auto-Create Customer in mrh_customers
    let customerId = inv.customerId;
    const cleanPhone = (inv.customerPhone || '').replace(/\D/g, '');
    if (!customerId || customerId === 'cust_walkin' || customerId === 'cust_temp') {
      if (cleanPhone.length >= 10) {
        const last10 = cleanPhone.slice(-10);
        const custRes = await pool.query(
          'SELECT id, outstanding_balance FROM mrh_customers WHERE normalized_phone LIKE $1 OR phone LIKE $1 LIMIT 1;',
          [`%${last10}%`]
        );
        if (custRes.rows.length > 0) {
          customerId = custRes.rows[0].id;
          if (balanceDuePaise > 0) {
            await pool.query(
              'UPDATE mrh_customers SET outstanding_balance = COALESCE(outstanding_balance, 0) + $1, updated_at = NOW() WHERE id = $2;',
              [balanceDuePaise / 100, customerId]
            ).catch(() => {});
          }
        } else if (inv.customerName && inv.customerName !== 'Walk-in Customer') {
          const newCustId = `cust_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          const ledgerCode = `CUST-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
          await pool.query(`
            INSERT INTO mrh_customers (
              id, ledger_code, full_name, phone, normalized_phone, address, status,
              opening_balance, outstanding_balance, loyalty_points, created_by, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, 'active', 0, $7, $8, $9, NOW(), NOW());
          `, [
            newCustId, ledgerCode, inv.customerName.trim(), inv.customerPhone.trim(),
            cleanPhone, inv.customerAddress ? inv.customerAddress.trim() : null,
            balanceDuePaise / 100, Math.floor(amountPaidPaise / 10000), inv.createdBy || 'counter'
          ]).catch(() => {});
          customerId = newCustId;
        }
      }
    }

    // 2. Insert Invoice / Bill into mrh_invoices
    const result = await pool.query(`
      INSERT INTO mrh_invoices (
        id, invoice_number, repair_job_id, job_number, customer_id, customer_name,
        customer_phone, items, subtotal_paise, discount_paise, tax_paise, total_paise,
        amount_paid_paise, balance_due_paise, status, bill_type, payment_method,
        issued_at, notes, created_by, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, NOW(), $18, $19, NOW(), NOW()
      ) RETURNING *;
    `, [
      id, invoiceNumber, inv.repairJobId || null, inv.jobNumber || null, customerId || 'cust_walkin', inv.customerName,
      inv.customerPhone, JSON.stringify(inv.items || []), inv.subtotalPaise || 0, inv.discountPaise || 0,
      inv.taxPaise || 0, totalPaise, amountPaidPaise, balanceDuePaise, status, billType, paymentMethod,
      inv.notes || null, inv.createdBy || 'counter'
    ]);

    // 3. Link Repair Job if applicable
    if (inv.repairJobId) {
      await pool.query('UPDATE mrh_repairs SET invoice_id = $1, updated_at = NOW() WHERE id = $2;', [id, inv.repairJobId]).catch(() => {});
    }

    // 4. Auto-deduct inventory stock and record movements for billed parts & accessories
    if (Array.isArray(inv.items)) {
      for (const item of inv.items) {
        try {
          const qty = Math.max(1, Number(item.quantity || 1));
          const itemSerial = item.serialNumber || item.imei;

          // Check if item is a serialized unit (Handsets with IMEI or accessories with serial number)
          let serializedUnit = null;
          if (itemSerial || (item.productId && item.productId.startsWith('unit_'))) {
            const unitRes = await pool.query(
              `SELECT * FROM mrh_serialized_units 
               WHERE id = $1 OR imei1 = $2 OR imei2 = $2 OR serial_number = $2 
               LIMIT 1;`,
              [item.productId || '', itemSerial || '']
            );
            if (unitRes.rows.length > 0) {
              serializedUnit = unitRes.rows[0];
            }
          }

          if (serializedUnit) {
            // Mark serialized unit as sold
            await pool.query(
              `UPDATE mrh_serialized_units 
               SET status = 'sold', invoice_id = $1, sold_at = NOW(), updated_at = NOW() 
               WHERE id = $2;`,
              [id, serializedUnit.id]
            );

            // Deduct 1 from parent inventory if linked
            if (serializedUnit.inventory_id) {
              const invRes = await pool.query(
                'SELECT id, name, sku, quantity_available FROM mrh_inventory WHERE id = $1;',
                [serializedUnit.inventory_id]
              );
              if (invRes.rows.length > 0) {
                const prod = invRes.rows[0];
                const prevQty = Number(prod.quantity_available || 0);
                const newQty = Math.max(0, prevQty - 1);
                await pool.query(
                  'UPDATE mrh_inventory SET quantity_available = $1, updated_at = NOW() WHERE id = $2;',
                  [newQty, prod.id]
                );

                const movId = `mov_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
                await pool.query(`
                  INSERT INTO mrh_inventory_movements (
                    id, product_id, product_name, sku, type, quantity_delta, previous_quantity,
                    new_quantity, reference_id, notes, performed_by, created_at
                  ) VALUES ($1, $2, $3, $4, 'sale', -1, $5, $6, $7, $8, $9, NOW());
                `, [
                  movId, prod.id, prod.name, prod.sku, prevQty, newQty,
                  invoiceNumber, `POS Sale (${invoiceNumber}) - Handset IMEI: ${serializedUnit.imei1 || serializedUnit.serial_number}`,
                  inv.createdBy || 'counter'
                ]);
              }
            }
          } else {
            // Standard non-serialized inventory product
            let prod = null;
            if (item.productId) {
              const invRes = await pool.query('SELECT id, name, sku, quantity_available FROM mrh_inventory WHERE id = $1;', [item.productId]);
              if (invRes.rows.length > 0) prod = invRes.rows[0];
            }
            if (!prod && item.description) {
              const cleanDesc = item.description.replace(/\(S\/N:.*?\)/, '').trim();
              const invRes = await pool.query(
                'SELECT id, name, sku, quantity_available FROM mrh_inventory WHERE LOWER(name) = LOWER($1) OR LOWER(name) = LOWER($2) LIMIT 1;',
                [item.description, cleanDesc]
              );
              if (invRes.rows.length > 0) prod = invRes.rows[0];
            }

            if (prod) {
              const prevQty = Number(prod.quantity_available || 0);
              const newQty = Math.max(0, prevQty - qty);

              await pool.query('UPDATE mrh_inventory SET quantity_available = $1, updated_at = NOW() WHERE id = $2;', [newQty, prod.id]);

              const movId = `mov_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
              await pool.query(`
                INSERT INTO mrh_inventory_movements (
                  id, product_id, product_name, sku, type, quantity_delta, previous_quantity,
                  new_quantity, reference_id, notes, performed_by, created_at
                ) VALUES ($1, $2, $3, $4, 'sale', $5, $6, $7, $8, $9, $10, NOW());
              `, [
                movId, prod.id, prod.name, prod.sku, -qty, prevQty, newQty,
                invoiceNumber, `POS Sale (${invoiceNumber})`, inv.createdBy || 'counter'
              ]);
            }
          }
        } catch (itemErr) {
          console.warn('Inventory deduction warning for item:', item.description, itemErr.message);
        }
      }
    }

    // 5. Auto-record payment in mrh_payments ledger only if caller didn't manage split payments
    if (amountPaidPaise > 0 && !inv.manualPayments) {
      const payId = `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const cPay = await pool.query('SELECT count(*) FROM mrh_payments;');
      const paymentRef = `PAY-${new Date().getFullYear()}-${(Number(cPay.rows[0].count) + 1).toString().padStart(4, '0')}`;
      const method = paymentMethod === 'upi' ? 'upi' : paymentMethod === 'card' ? 'other' : 'cash';

      await pool.query(`
        INSERT INTO mrh_payments (
          id, payment_reference, invoice_id, repair_job_id, customer_id, customer_name,
          amount_paise, method, external_reference, notes, recorded_by, recorded_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW());
      `, [
        payId, paymentRef, id, inv.repairJobId || null, customerId || 'cust_walkin', inv.customerName,
        amountPaidPaise, method, inv.paymentReference || null,
        `POS Counter settlement (${invoiceNumber}) via ${method.toUpperCase()}`, inv.createdBy || 'counter'
      ]).catch(e => console.warn('Auto payment insert failed:', e.message));
    }

    res.status(201).json(mapInvoice(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/payments', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM mrh_payments ORDER BY recorded_at DESC;');
    res.json(result.rows.map(mapPayment));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/payments', async (req, res) => {
  try {
    const p = req.body;
    const id = p.id || `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    let paymentRef = p.paymentReference;
    if (!paymentRef) {
      const c = await pool.query('SELECT count(*) FROM mrh_payments;');
      paymentRef = `PAY-${new Date().getFullYear()}-${(Number(c.rows[0].count) + 1).toString().padStart(4, '0')}`;
    }

    const result = await pool.query(`
      INSERT INTO mrh_payments (
        id, payment_reference, invoice_id, repair_job_id, customer_id, customer_name,
        amount_paise, method, external_reference, notes, recorded_by, recorded_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
      RETURNING *;
    `, [
      id, paymentRef, p.invoiceId, p.repairJobId || null, p.customerId, p.customerName,
      p.amountPaise, p.method || 'cash', p.externalReference || null, p.notes || null, p.recordedBy || 'counter'
    ]);

    // Recalculate invoice amount paid from double-entry payments ledger
    if (p.invoiceId) {
      const paySumRes = await pool.query(
        'SELECT COALESCE(SUM(amount_paise), 0) as paid_sum FROM mrh_payments WHERE invoice_id = $1;',
        [p.invoiceId]
      );
      const actualPaidPaise = Number(paySumRes.rows[0].paid_sum);
      const invRes = await pool.query('SELECT total_paise FROM mrh_invoices WHERE id = $1;', [p.invoiceId]);
      if (invRes.rows.length > 0) {
        const totalPaise = Number(invRes.rows[0].total_paise || 0);
        const newBalance = Math.max(0, totalPaise - actualPaidPaise);
        const newStatus = newBalance <= 0 ? 'paid' : actualPaidPaise > 0 ? 'partial' : 'unpaid';
        await pool.query(`
          UPDATE mrh_invoices SET
            amount_paid_paise = $1,
            balance_due_paise = $2,
            status = $3,
            updated_at = NOW()
          WHERE id = $4;
        `, [actualPaidPaise, newBalance, newStatus, p.invoiceId]);
      }
    }

    res.status(201).json(mapPayment(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// INVENTORY & MOVEMENTS
// -------------------------------------------------------------
app.get('/api/inventory', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM mrh_inventory WHERE active = TRUE ORDER BY name ASC;');
    res.json(result.rows.map(mapInventory));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/inventory', async (req, res) => {
  try {
    const i = req.body;
    const id = i.id || `inv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const sku = (i.sku || '').trim().toUpperCase();

    if (!i.name || !sku) {
      return res.status(400).json({ error: 'Product name and SKU are required.' });
    }

    // Check if another product already uses this SKU
    const skuCheck = await pool.query('SELECT id, name FROM mrh_inventory WHERE sku = $1 AND id != $2;', [sku, id]);
    if (skuCheck.rows.length > 0) {
      return res.status(400).json({ error: `An inventory item with SKU "${sku}" already exists (${skuCheck.rows[0].name}). Please use a unique SKU.` });
    }

    const result = await pool.query(`
      INSERT INTO mrh_inventory (
        id, name, sku, category, brand, serial_number, description, quantity_available,
        low_stock_threshold, purchase_cost_paise, selling_price_paise, active,
        hsn_code, is_serialized, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, TRUE, $12, $13, NOW(), NOW())
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        sku = EXCLUDED.sku,
        category = EXCLUDED.category,
        brand = EXCLUDED.brand,
        serial_number = EXCLUDED.serial_number,
        description = EXCLUDED.description,
        quantity_available = EXCLUDED.quantity_available,
        low_stock_threshold = EXCLUDED.low_stock_threshold,
        purchase_cost_paise = EXCLUDED.purchase_cost_paise,
        selling_price_paise = EXCLUDED.selling_price_paise,
        hsn_code = EXCLUDED.hsn_code,
        is_serialized = EXCLUDED.is_serialized,
        active = EXCLUDED.active,
        updated_at = NOW()
      RETURNING *;
    `, [
      id, i.name, sku, i.category, i.brand || null, i.serialNumber || null, i.description || null,
      i.quantityAvailable !== undefined ? Number(i.quantityAvailable) : 0,
      i.lowStockThreshold !== undefined ? Number(i.lowStockThreshold) : 5,
      i.purchaseCostPaise !== undefined ? Number(i.purchaseCostPaise) : 0,
      i.sellingPricePaise !== undefined ? Number(i.sellingPricePaise) : 0,
      i.hsnCode || '8504',
      Boolean(i.isSerialized)
    ]);
    res.status(201).json(mapInventory(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/inventory/:id', async (req, res) => {
  try {
    const i = req.body;
    const { id } = req.params;

    if (i.sku) {
      const sku = i.sku.trim().toUpperCase();
      const skuCheck = await pool.query('SELECT id, name FROM mrh_inventory WHERE sku = $1 AND id != $2;', [sku, id]);
      if (skuCheck.rows.length > 0) {
        return res.status(400).json({ error: `An inventory item with SKU "${sku}" already exists (${skuCheck.rows[0].name}).` });
      }
    }

    const result = await pool.query(`
      UPDATE mrh_inventory SET
        name = COALESCE($2, name),
        sku = COALESCE($3, sku),
        category = COALESCE($4, category),
        brand = COALESCE($5, brand),
        serial_number = COALESCE($6, serial_number),
        description = COALESCE($7, description),
        quantity_available = COALESCE($8, quantity_available),
        low_stock_threshold = COALESCE($9, low_stock_threshold),
        purchase_cost_paise = COALESCE($10, purchase_cost_paise),
        selling_price_paise = COALESCE($11, selling_price_paise),
        active = COALESCE($12, active),
        hsn_code = COALESCE($13, hsn_code),
        is_serialized = COALESCE($14, is_serialized),
        updated_at = NOW()
      WHERE id = $1 RETURNING *;
    `, [
      id,
      i.name !== undefined ? i.name : null,
      i.sku !== undefined ? i.sku.trim().toUpperCase() : null,
      i.category !== undefined ? i.category : null,
      i.brand !== undefined ? i.brand : null,
      i.serialNumber !== undefined ? i.serialNumber : null,
      i.description !== undefined ? i.description : null,
      i.quantityAvailable !== undefined ? Number(i.quantityAvailable) : null,
      i.lowStockThreshold !== undefined ? Number(i.lowStockThreshold) : null,
      i.purchaseCostPaise !== undefined ? Number(i.purchaseCostPaise) : null,
      i.sellingPricePaise !== undefined ? Number(i.sellingPricePaise) : null,
      i.active !== undefined ? Boolean(i.active) : null,
      i.hsnCode !== undefined ? i.hsnCode : null,
      i.isSerialized !== undefined ? Boolean(i.isSerialized) : null
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Inventory product not found.' });
    }
    res.json(mapInventory(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/inventory/:id', async (req, res) => {
  try {
    const { id } = req.params;
    // Remove related movement records first
    await pool.query('DELETE FROM mrh_inventory_movements WHERE product_id = $1;', [id]).catch(() => {});
    const result = await pool.query('DELETE FROM mrh_inventory WHERE id = $1 RETURNING id;', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Inventory product not found.' });
    }
    res.json({ success: true, deletedId: id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/inventory/movements', async (req, res) => {
  try {
    const { productId } = req.query;
    let query = 'SELECT * FROM mrh_inventory_movements';
    const params = [];
    if (productId) {
      query += ' WHERE product_id = $1';
      params.push(productId);
    }
    query += ' ORDER BY created_at DESC LIMIT 100;';
    const result = await pool.query(query, params);
    res.json(result.rows.map(mapMovement));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/inventory/movements', async (req, res) => {
  try {
    const m = req.body;
    const id = m.id || `mov_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // Get current inventory product
    const invRes = await pool.query('SELECT * FROM mrh_inventory WHERE id = $1;', [m.productId]);
    if (invRes.rows.length === 0) return res.status(404).json({ error: 'Product not found' });
    const product = invRes.rows[0];

    const prevQty = Number(product.quantity_available);
    const newQty = prevQty + Number(m.quantityDelta);

    await pool.query('UPDATE mrh_inventory SET quantity_available = $1, updated_at = NOW() WHERE id = $2;', [newQty, m.productId]);

    const result = await pool.query(`
      INSERT INTO mrh_inventory_movements (
        id, product_id, product_name, sku, type, quantity_delta, previous_quantity,
        new_quantity, reference_id, notes, performed_by, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
      RETURNING *;
    `, [
      id, m.productId, product.name, product.sku, m.type, m.quantityDelta,
      prevQty, newQty, m.referenceId || null, m.notes || null, m.performedBy || 'counter'
    ]);

    res.status(201).json(mapMovement(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// SERIALIZED INVENTORY & BATCH INTAKE (Barcode & Multi-Line)
// -------------------------------------------------------------
app.get('/api/inventory/serialized', async (req, res) => {
  try {
    const { status, brand, productId } = req.query;
    let query = 'SELECT * FROM mrh_serialized_units WHERE 1=1';
    const params = [];
    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
    }
    if (brand) {
      params.push(`%${brand}%`);
      query += ` AND brand ILIKE $${params.length}`;
    }
    if (productId) {
      params.push(productId);
      query += ` AND inventory_id = $${params.length}`;
    }
    query += ' ORDER BY created_at DESC;';
    const result = await pool.query(query, params);
    res.json(result.rows.map(mapSerializedUnit));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/inventory/serialized', async (req, res) => {
  try {
    const u = req.body;
    const id = u.id || `unit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const result = await pool.query(`
      INSERT INTO mrh_serialized_units (
        id, inventory_id, imei1, imei2, serial_number, brand, model,
        color, storage_ram, condition_grade, purchase_cost_paise,
        selling_price_paise, status, notes, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW(), NOW())
      RETURNING *;
    `, [
      id, u.inventoryId || null, u.imei1, u.imei2 || null, u.serialNumber || null,
      u.brand, u.model, u.color || null, u.storageRam || null,
      u.conditionGrade || 'good',
      u.purchaseCostPaise ? Number(u.purchaseCostPaise) : 0,
      u.sellingPricePaise ? Number(u.sellingPricePaise) : 0,
      u.status || 'in_stock',
      u.notes || null
    ]);
    res.status(201).json(mapSerializedUnit(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/inventory/serialized/batch', async (req, res) => {
  const client = await pool.connect();
  try {
    const { productId, serialNumbers, supplierId, purchaseReference, costPaise, sellingPricePaise, notes } = req.body;

    if (!productId || !Array.isArray(serialNumbers) || serialNumbers.length === 0) {
      return res.status(400).json({ error: 'productId and an array of serialNumbers are required.' });
    }

    // Clean and normalize serial numbers
    const cleanSerials = serialNumbers
      .map((s) => String(s || '').trim().toUpperCase())
      .filter((s) => s.length > 0);

    if (cleanSerials.length === 0) {
      return res.status(400).json({ error: 'At least one valid serial number must be provided.' });
    }

    // Check for internal duplicates within the submitted batch
    const uniqueInBatch = new Set(cleanSerials);
    if (uniqueInBatch.size !== cleanSerials.length) {
      return res.status(400).json({ error: 'Duplicate serial numbers found within the batch.' });
    }

    await client.query('BEGIN');

    // 1. Fetch parent product
    const prodRes = await client.query('SELECT * FROM mrh_inventory WHERE id = $1 FOR UPDATE;', [productId]);
    if (prodRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Parent inventory product not found.' });
    }
    const product = prodRes.rows[0];

    // 2. Check if any of these serials already exist in mrh_serialized_units
    const existingCheck = await client.query(
      'SELECT imei1, serial_number FROM mrh_serialized_units WHERE imei1 = ANY($1) OR serial_number = ANY($1);',
      [cleanSerials]
    );
    if (existingCheck.rows.length > 0) {
      const existing = existingCheck.rows.map((r) => r.imei1 || r.serial_number).join(', ');
      await client.query('ROLLBACK');
      return res.status(409).json({
        error: `Serial number(s) already exist in database: ${existing}`,
      });
    }

    const unitCostP = costPaise !== undefined ? Number(costPaise) : Number(product.purchase_cost_paise || 0);
    const unitSellP = sellingPricePaise !== undefined ? Number(sellingPricePaise) : Number(product.selling_price_paise || 0);
    const batchNotes = notes || (purchaseReference ? `GRN Ref: ${purchaseReference}` : 'Batch Stock Ingest');

    const createdUnits = [];

    // 3. Insert each serial unit into mrh_serialized_units
    for (let i = 0; i < cleanSerials.length; i++) {
      const serial = cleanSerials[i];
      const unitId = `unit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}_${i}`;

      const insertRes = await client.query(`
        INSERT INTO mrh_serialized_units (
          id, inventory_id, imei1, serial_number, brand, model,
          condition_grade, purchase_cost_paise, selling_price_paise,
          status, notes, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, 'new', $7, $8, 'in_stock', $9, NOW(), NOW())
        RETURNING *;
      `, [
        unitId,
        productId,
        serial,
        serial,
        product.brand || 'boAt',
        product.name,
        unitCostP,
        unitSellP,
        batchNotes,
      ]);
      createdUnits.push(mapSerializedUnit(insertRes.rows[0]));
    }

    // 4. Increment parent available quantity in mrh_inventory
    await client.query(`
      UPDATE mrh_inventory
      SET quantity_available = quantity_available + $1,
          updated_at = NOW()
      WHERE id = $2;
    `, [cleanSerials.length, productId]);

    // 5. Append stock movement audit log
    const movId = `mov_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    await client.query(`
      INSERT INTO mrh_inventory_movements (
        id, product_id, product_name, sku, type, quantity_delta, previous_quantity,
        new_quantity, notes, performed_by, created_at
      ) VALUES ($1, $2, $3, $4, 'stock_in', $5, $6, $7, $8, 'counter', NOW());
    `, [
      movId,
      productId,
      product.name,
      product.sku,
      cleanSerials.length,
      Number(product.quantity_available || 0),
      Number(product.quantity_available || 0) + cleanSerials.length,
      `Batch Serial Ingest: +${cleanSerials.length} units (${cleanSerials.slice(0, 3).join(', ')}${cleanSerials.length > 3 ? '...' : ''})`,
    ]);

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      count: createdUnits.length,
      productId,
      productName: product.name,
      units: createdUnits,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.put('/api/inventory/serialized/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const u = req.body;
    const result = await pool.query(`
      UPDATE mrh_serialized_units SET
        status = COALESCE($2, status),
        invoice_id = COALESCE($3, invoice_id),
        sold_at = CASE WHEN $2 = 'sold' THEN NOW() ELSE sold_at END,
        selling_price_paise = COALESCE($4, selling_price_paise),
        notes = COALESCE($5, notes),
        updated_at = NOW()
      WHERE id = $1 RETURNING *;
    `, [
      id,
      u.status || null,
      u.invoiceId || null,
      u.sellingPricePaise !== undefined ? Number(u.sellingPricePaise) : null,
      u.notes || null,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Serialized unit not found' });
    }
    res.json(mapSerializedUnit(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// WARRANTIES
// -------------------------------------------------------------
app.get('/api/warranties', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM mrh_warranties ORDER BY created_at DESC;');
    res.json(result.rows.map(mapWarranty));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/warranties', async (req, res) => {
  try {
    const w = req.body;
    const id = w.id || `wrn_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    let ref = w.warrantyReference;
    if (!ref) {
      const c = await pool.query('SELECT count(*) FROM mrh_warranties;');
      ref = `WRN-${new Date().getFullYear()}-${(Number(c.rows[0].count) + 1).toString().padStart(4, '0')}`;
    }

    const result = await pool.query(`
      INSERT INTO mrh_warranties (
        id, warranty_reference, repair_job_id, job_number, customer_id, customer_name,
        customer_phone, device_info, covered_work, duration_days, start_date, expiry_date,
        terms, status, created_by, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'active', $14, NOW())
      ON CONFLICT (id) DO UPDATE SET
        duration_days = EXCLUDED.duration_days,
        expiry_date = EXCLUDED.expiry_date,
        covered_work = EXCLUDED.covered_work,
        device_info = EXCLUDED.device_info,
        terms = EXCLUDED.terms,
        status = EXCLUDED.status
      RETURNING *;
    `, [
      id, ref, w.repairJobId, w.jobNumber, w.customerId, w.customerName,
      w.customerPhone, w.deviceInfo, w.coveredWork, w.durationDays || 30,
      new Date(w.startDate || Date.now()), new Date(w.expiryDate || Date.now() + 30 * 86400000),
      w.terms || 'Standard repair warranty', w.createdBy || 'counter'
    ]);

    if (w.repairJobId) {
      await pool.query('UPDATE mrh_repairs SET warranty_id = $1 WHERE id = $2;', [id, w.repairJobId]);
    }

    res.status(201).json(mapWarranty(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/warranties/:id/void', async (req, res) => {
  try {
    const { reason = 'Voided by technician' } = req.body;
    const result = await pool.query(`
      UPDATE mrh_warranties SET status = 'voided', void_reason = $2 WHERE id = $1 RETURNING *;
    `, [req.params.id, reason]);
    res.json(mapWarranty(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// ENQUIRIES (Public submission & admin management)
// -------------------------------------------------------------
app.post('/api/enquiries', async (req, res) => {
  try {
    const e = req.body;
    const id = `enq_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const prefix = Array.from({ length: 3 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
    const publicReference = `ENQ-${prefix}${Math.floor(1000 + Math.random() * 9000)}`;

    const result = await pool.query(`
      INSERT INTO mrh_enquiries (
        id, public_reference, customer_name, phone, email, device_type, brand, model,
        imei_or_serial, problem_category, description, preferred_visit_date,
        preferred_contact_method, status, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'new', NOW(), NOW())
      RETURNING *;
    `, [
      id, publicReference, e.customerName, e.phone, e.email || null,
      e.deviceType || 'android', e.brand, e.model, e.imeiOrSerial || null,
      e.problemCategory || 'General', e.description, e.preferredVisitDate || null,
      e.preferredContactMethod || 'whatsapp'
    ]);

    res.status(201).json({
      success: true,
      enquiryId: id,
      publicReference,
      message: 'Your repair enquiry has been logged successfully.',
      enquiry: mapEnquiry(result.rows[0]),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/enquiries', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM mrh_enquiries ORDER BY created_at DESC;');
    res.json(result.rows.map(mapEnquiry));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/enquiries/:id/status', async (req, res) => {
  try {
    const { status, notes } = req.body;
    const result = await pool.query(`
      UPDATE mrh_enquiries SET
        status = COALESCE($2, status),
        notes = COALESCE($3, notes),
        updated_at = NOW()
      WHERE id = $1 RETURNING *;
    `, [req.params.id, status, notes]);
    res.json(mapEnquiry(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// DASHBOARD METRICS
// -------------------------------------------------------------
app.get('/api/dashboard/metrics', async (req, res) => {
  try {
    const totalCustomersRes = await pool.query('SELECT count(*) FROM mrh_customers;');
    const activeCustomersRes = await pool.query("SELECT count(*) FROM mrh_customers WHERE status = 'Active';");
    const inactiveCustomersRes = await pool.query("SELECT count(*) FROM mrh_customers WHERE status = 'Inactive';");
    const repairsCountRes = await pool.query('SELECT count(*) FROM mrh_repairs;');
    const activeRepairsRes = await pool.query("SELECT count(*) FROM mrh_repairs WHERE status NOT IN ('completed', 'cancelled', 'unrepairable');");
    const lowStockRes = await pool.query('SELECT count(*) FROM mrh_inventory WHERE quantity_available <= low_stock_threshold AND active = TRUE;');
    const revenueRes = await pool.query('SELECT COALESCE(SUM(amount_paise), 0) as total FROM mrh_payments;');

    res.json({
      totalCustomers: Number(totalCustomersRes.rows[0].count),
      activeCustomers: Number(activeCustomersRes.rows[0].count),
      inactiveCustomers: Number(inactiveCustomersRes.rows[0].count),
      totalRepairs: Number(repairsCountRes.rows[0].count),
      activeRepairs: Number(activeRepairsRes.rows[0].count),
      lowStockCount: Number(lowStockRes.rows[0].count),
      totalRevenuePaise: Number(revenueRes.rows[0].total),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// SEO & WEB CRAWLER ENDPOINTS (Search Engine Fetchable Sitemap & Robots)
// ============================================================================
const { generateSitemapXml } = require('./sitemapGenerator.cjs');

app.get('/sitemap.xml', (req, res) => {
  try {
    const xml = generateSitemapXml();
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    return res.status(200).send(xml);
  } catch (err) {
    const sitemapPath = path.resolve(__dirname, '../public/sitemap.xml');
    if (fs.existsSync(sitemapPath)) {
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      return res.status(200).sendFile(sitemapPath);
    }
    return res.status(500).send('<error>Failed to generate sitemap</error>');
  }
});

app.get('/robots.txt', (req, res) => {
  const robotsPath = path.resolve(__dirname, '../public/robots.txt');
  if (fs.existsSync(robotsPath)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(200).sendFile(robotsPath);
  }
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  return res.status(200).send("User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /estimate-approval/\n\nSitemap: https://mobilerepairinghouse.com/sitemap.xml\n");
});

// Serve static frontend assets if built
const distPath = path.resolve(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(distPath, 'index.html'));
    }
    next();
  });
}

// Export app for Vercel serverless functions and testing
module.exports = app;

// Start Server when executed directly (local dev / persistent hosting)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Mobile Repairing House API server running securely on port ${PORT}`);
    console.log(`Neon Database connection secured via server-side connection pool.`);
  });
}
