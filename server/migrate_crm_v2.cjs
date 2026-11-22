const crypto = require('crypto');
const { pool } = require('./db.cjs');

function hashPin(pin) {
  return crypto.createHash('sha256').update(`mrh_pin_salt_${pin}`).digest('hex');
}

async function runCrmMigration() {
  const client = await pool.connect();
  try {
    console.log('--- Starting CRM Material Design 3 Schema Migration ---');
    await client.query('BEGIN');

    // 1. Enhance mrh_users with PIN & security credentials
    console.log('[1/12] Updating mrh_users table with PIN authentication...');
    await client.query(`
      ALTER TABLE mrh_users 
        ADD COLUMN IF NOT EXISTS pin_hash VARCHAR,
        ADD COLUMN IF NOT EXISTS security_pin_hash VARCHAR,
        ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '{}'::jsonb;
    `);

    // Seed default 4-digit staff PINs and 6-digit Owner Master Security PIN ('973278')
    const ownerSecurityPinHash = hashPin('973278'); // Owner Debasish master security PIN
    const ownerQuickPinHash = hashPin('1234');       // Debasish quick PIN
    const managerQuickPinHash = hashPin('2345');     // Mrinmoy quick PIN
    const techQuickPinHash = hashPin('3456');        // Subir quick PIN

    await client.query(`
      UPDATE mrh_users 
      SET pin_hash = $1, security_pin_hash = $2, role = 'owner'
      WHERE uid = 'owner_debasish' AND pin_hash IS NULL;
    `, [ownerQuickPinHash, ownerSecurityPinHash]);

    await client.query(`
      UPDATE mrh_users 
      SET pin_hash = $1, role = 'manager'
      WHERE uid = 'staff_1795090019016_j5zop' AND pin_hash IS NULL;
    `, [managerQuickPinHash]);

    await client.query(`
      UPDATE mrh_users 
      SET pin_hash = $1, role = 'technician'
      WHERE uid = 'staff_tech_subir' AND pin_hash IS NULL;
    `, [techQuickPinHash]);

    // Add Cashier user if not exists
    const cashierHash = crypto.createHash('sha256').update('Cashier@2026').digest('hex');
    const cashierQuickPinHash = hashPin('4567');
    await client.query(`
      INSERT INTO mrh_users (uid, email, display_name, role, phone, active, password_hash, pin_hash)
      VALUES ('staff_cashier_rahul', 'rahul@mobilerepairinghouse.com', 'Rahul Shaw (Cashier)', 'cashier', '+91 98311 55667', TRUE, $1, $2)
      ON CONFLICT (uid) DO NOTHING;
    `, [cashierHash, cashierQuickPinHash]);

    // 2. Enhance mrh_customers with credit limits and integer paise balance
    console.log('[2/12] Enhancing mrh_customers with credit limit and integer paise balance...');
    await client.query(`
      ALTER TABLE mrh_customers 
        ADD COLUMN IF NOT EXISTS credit_limit_paise BIGINT DEFAULT 500000,
        ADD COLUMN IF NOT EXISTS outstanding_balance_paise BIGINT DEFAULT 0;
    `);

    // Backfill outstanding_balance_paise from numeric outstanding_balance
    await client.query(`
      UPDATE mrh_customers 
      SET outstanding_balance_paise = ROUND(COALESCE(outstanding_balance, 0) * 100)
      WHERE outstanding_balance_paise = 0 AND outstanding_balance > 0;
    `);

    // 3. Create mrh_customer_ledger (Double-Entry Udhar Khata)
    console.log('[3/12] Creating mrh_customer_ledger (Immutable Double-Entry Udhar Ledger)...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS mrh_customer_ledger (
        id VARCHAR PRIMARY KEY,
        customer_id VARCHAR NOT NULL REFERENCES mrh_customers(id) ON DELETE CASCADE,
        entry_type VARCHAR NOT NULL, -- 'debit' (balance owed increases) | 'credit' (repayment received)
        amount_paise BIGINT NOT NULL,
        running_balance_paise BIGINT NOT NULL,
        reference_type VARCHAR NOT NULL, -- 'invoice', 'payment', 'opening_balance', 'adjustment', 'writeoff'
        reference_id VARCHAR,
        idempotency_key VARCHAR UNIQUE,
        notes TEXT,
        recorded_by VARCHAR,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_mrh_cust_ledger_cust ON mrh_customer_ledger(customer_id);
      CREATE INDEX IF NOT EXISTS idx_mrh_cust_ledger_created ON mrh_customer_ledger(created_at);
      CREATE INDEX IF NOT EXISTS idx_mrh_cust_ledger_type ON mrh_customer_ledger(entry_type);
    `);

    // Backfill customer ledger for any customer with positive balance
    console.log('[4/12] Backfilling initial opening balance entries into mrh_customer_ledger...');
    const custsWithDue = await client.query(`
      SELECT id, outstanding_balance_paise, full_name, phone 
      FROM mrh_customers 
      WHERE outstanding_balance_paise > 0 
      AND id NOT IN (SELECT DISTINCT customer_id FROM mrh_customer_ledger);
    `);

    for (const c of custsWithDue.rows) {
      const ledgerEntryId = `led_init_${c.id}_${Date.now()}`;
      await client.query(`
        INSERT INTO mrh_customer_ledger (id, customer_id, entry_type, amount_paise, running_balance_paise, reference_type, notes, recorded_by)
        VALUES ($1, $2, 'debit', $3, $3, 'opening_balance', 'Migrated opening balance from customer registry', 'system');
      `, [ledgerEntryId, c.id, c.outstanding_balance_paise]);
    }

    // 4. Enhance mrh_inventory with HSN & Serialized flag
    console.log('[5/12] Enhancing mrh_inventory with HSN & serialized stock flags...');
    await client.query(`
      ALTER TABLE mrh_inventory 
        ADD COLUMN IF NOT EXISTS hsn_code VARCHAR DEFAULT '8504',
        ADD COLUMN IF NOT EXISTS is_serialized BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS min_stock_alert INT DEFAULT 3;
    `);

    // 5. Create mrh_serialized_units (Handsets with IMEI1, IMEI2, Condition)
    console.log('[6/12] Creating mrh_serialized_units (IMEI tracking for mobile phones)...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS mrh_serialized_units (
        id VARCHAR PRIMARY KEY,
        inventory_id VARCHAR REFERENCES mrh_inventory(id) ON DELETE SET NULL,
        imei1 VARCHAR UNIQUE NOT NULL,
        imei2 VARCHAR,
        serial_number VARCHAR,
        brand VARCHAR NOT NULL,
        model VARCHAR NOT NULL,
        color VARCHAR,
        storage_ram VARCHAR,
        condition_grade VARCHAR DEFAULT 'good', -- 'new', 'like_new', 'good', 'fair'
        purchase_cost_paise BIGINT NOT NULL DEFAULT 0,
        selling_price_paise BIGINT NOT NULL DEFAULT 0,
        status VARCHAR NOT NULL DEFAULT 'in_stock', -- 'in_stock', 'sold', 'in_repair', 'returned'
        purchase_id VARCHAR,
        invoice_id VARCHAR,
        sold_at TIMESTAMPTZ,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_mrh_serialized_imei1 ON mrh_serialized_units(imei1);
      CREATE INDEX IF NOT EXISTS idx_mrh_serialized_status ON mrh_serialized_units(status);
      CREATE INDEX IF NOT EXISTS idx_mrh_serialized_inv ON mrh_serialized_units(inventory_id);
    `);

    // 6. Create mrh_suppliers and mrh_supplier_ledger
    console.log('[7/12] Creating mrh_suppliers & mrh_supplier_ledger (Supplier Payables)...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS mrh_suppliers (
        id VARCHAR PRIMARY KEY,
        company_name VARCHAR NOT NULL,
        contact_person VARCHAR,
        phone VARCHAR NOT NULL,
        email VARCHAR,
        gstin VARCHAR,
        address TEXT,
        outstanding_payable_paise BIGINT DEFAULT 0,
        active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS mrh_supplier_ledger (
        id VARCHAR PRIMARY KEY,
        supplier_id VARCHAR NOT NULL REFERENCES mrh_suppliers(id) ON DELETE CASCADE,
        entry_type VARCHAR NOT NULL, -- 'credit' (payable increase from purchase) | 'debit' (payment made)
        amount_paise BIGINT NOT NULL,
        running_balance_paise BIGINT NOT NULL,
        reference_type VARCHAR NOT NULL, -- 'purchase', 'payment', 'return', 'adjustment'
        reference_id VARCHAR,
        notes TEXT,
        recorded_by VARCHAR,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_mrh_supplier_ledger_supp ON mrh_supplier_ledger(supplier_id);
    `);

    // 7. Create mrh_purchases and mrh_purchase_items (GRN & PO)
    console.log('[8/12] Creating mrh_purchases & mrh_purchase_items...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS mrh_purchases (
        id VARCHAR PRIMARY KEY,
        po_number VARCHAR UNIQUE NOT NULL,
        supplier_id VARCHAR REFERENCES mrh_suppliers(id) ON DELETE SET NULL,
        supplier_invoice_number VARCHAR,
        supplier_invoice_date DATE,
        total_cost_paise BIGINT NOT NULL DEFAULT 0,
        amount_paid_paise BIGINT NOT NULL DEFAULT 0,
        balance_payable_paise BIGINT NOT NULL DEFAULT 0,
        status VARCHAR DEFAULT 'received',
        notes TEXT,
        received_by VARCHAR,
        received_at TIMESTAMPTZ DEFAULT NOW(),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS mrh_purchase_items (
        id VARCHAR PRIMARY KEY,
        purchase_id VARCHAR NOT NULL REFERENCES mrh_purchases(id) ON DELETE CASCADE,
        item_type VARCHAR NOT NULL, -- 'quantity_product' | 'serialized_phone'
        inventory_id VARCHAR,
        description VARCHAR NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        unit_cost_paise BIGINT NOT NULL,
        total_cost_paise BIGINT NOT NULL,
        imei_list JSONB DEFAULT '[]'::jsonb
      );
    `);

    // 8. Create mrh_audit_logs (Immutable Audit Trail)
    console.log('[9/12] Creating mrh_audit_logs (Financial & Security Audit Trail)...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS mrh_audit_logs (
        id VARCHAR PRIMARY KEY,
        event_type VARCHAR NOT NULL, -- 'void_bill', 'discount_override', 'price_edit', 'stock_adjust', 'udhar_writeoff', 'staff_pin_elevate'
        entity_type VARCHAR NOT NULL,
        entity_id VARCHAR,
        performed_by VARCHAR NOT NULL,
        authorized_by VARCHAR,
        old_values JSONB,
        new_values JSONB,
        reason TEXT,
        ip_address VARCHAR,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_mrh_audit_event ON mrh_audit_logs(event_type);
      CREATE INDEX IF NOT EXISTS idx_mrh_audit_created ON mrh_audit_logs(created_at);
      CREATE INDEX IF NOT EXISTS idx_mrh_audit_perf ON mrh_audit_logs(performed_by);
    `);

    // 9. Create mrh_staff_shifts (Cash Drawer Z-Reports)
    console.log('[10/12] Creating mrh_staff_shifts (Cash Drawer Shifts & Z-Reports)...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS mrh_staff_shifts (
        id VARCHAR PRIMARY KEY,
        staff_id VARCHAR REFERENCES mrh_users(uid) ON DELETE SET NULL,
        staff_name VARCHAR,
        opened_at TIMESTAMPTZ DEFAULT NOW(),
        closed_at TIMESTAMPTZ,
        opening_cash_drawer_paise BIGINT DEFAULT 0,
        expected_cash_drawer_paise BIGINT DEFAULT 0,
        counted_cash_drawer_paise BIGINT DEFAULT 0,
        cash_variance_paise BIGINT DEFAULT 0,
        denominations JSONB DEFAULT '{}'::jsonb,
        closing_notes TEXT,
        verified_by VARCHAR,
        status VARCHAR DEFAULT 'open'
      );
      CREATE INDEX IF NOT EXISTS idx_mrh_shifts_opened ON mrh_staff_shifts(opened_at);
      CREATE INDEX IF NOT EXISTS idx_mrh_shifts_status ON mrh_staff_shifts(status);
    `);

    // 10. Enhance mrh_invoices and mrh_payments with Idempotency & Bill of Supply
    console.log('[11/12] Enhancing mrh_invoices & mrh_payments with idempotency keys...');
    await client.query(`
      ALTER TABLE mrh_invoices 
        ADD COLUMN IF NOT EXISTS round_off_paise BIGINT DEFAULT 0,
        ADD COLUMN IF NOT EXISTS payment_status VARCHAR DEFAULT 'paid',
        ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR;

      CREATE UNIQUE INDEX IF NOT EXISTS idx_mrh_invoices_idemp 
        ON mrh_invoices(idempotency_key) WHERE idempotency_key IS NOT NULL;

      ALTER TABLE mrh_payments 
        ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR;

      CREATE UNIQUE INDEX IF NOT EXISTS idx_mrh_payments_idemp 
        ON mrh_payments(idempotency_key) WHERE idempotency_key IS NOT NULL;

      ALTER TABLE mrh_repairs 
        ADD COLUMN IF NOT EXISTS passcode_handling_policy VARCHAR DEFAULT 'physical_check_passed',
        ADD COLUMN IF NOT EXISTS encrypted_passcode VARCHAR,
        ADD COLUMN IF NOT EXISTS estimated_cost_paise BIGINT DEFAULT 0,
        ADD COLUMN IF NOT EXISTS advance_paid_paise BIGINT DEFAULT 0;

      CREATE TABLE IF NOT EXISTS mrh_repair_parts (
        id VARCHAR PRIMARY KEY,
        repair_job_id VARCHAR REFERENCES mrh_repairs(id) ON DELETE CASCADE,
        inventory_id VARCHAR REFERENCES mrh_inventory(id) ON DELETE SET NULL,
        part_name VARCHAR NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        unit_cost_paise BIGINT NOT NULL DEFAULT 0,
        unit_price_paise BIGINT NOT NULL DEFAULT 0,
        consumed_by VARCHAR,
        consumed_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 11. Seed realistic mobile shop wholesale suppliers & serialized phones
    console.log('[12/12] Seeding wholesale suppliers, sample serialized mobile inventory...');

    // Suppliers
    const suppliers = [
      {
        id: 'supp_kol_chandni_dist',
        company: 'Kolkata Mobile Wholesale Dist (Chandni Chowk)',
        contact: 'Bikash Agarwal',
        phone: '+91 98302 44912',
        email: 'bikash@kolkatamobilewholesale.com',
        gstin: '19AAECK4819Q1Z4',
        address: '14, Princep Street, Chandni Chowk, Kolkata 700072',
        payable: 1540000, // ₹15,400.00
      },
      {
        id: 'supp_eastern_spares',
        company: 'Eastern Spares & Accessories Co',
        contact: 'Manoj Kumar Gupta',
        phone: '+91 98310 99441',
        email: 'orders@easternspares.in',
        gstin: '19BCKPG9102A1Z8',
        address: '88, Ganesh Chandra Avenue, Kolkata 700013',
        payable: 820000, // ₹8,200.00
      },
      {
        id: 'supp_dunlop_local_hub',
        company: 'Dunlop Local Display & Tool Supplies',
        contact: 'Subhashish Dey',
        phone: '+91 97321 00192',
        email: 'subhashish@dunlopparts.com',
        gstin: '19AALPD2019M1ZB',
        address: '138 B.T. Road, Dunlop, Kolkata 700108',
        payable: 0,
      },
    ];

    for (const s of suppliers) {
      await client.query(`
        INSERT INTO mrh_suppliers (id, company_name, contact_person, phone, email, gstin, address, outstanding_payable_paise, active)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
        ON CONFLICT (id) DO NOTHING;
      `, [s.id, s.company, s.contact, s.phone, s.email, s.gstin, s.address, s.payable]);
    }

    // Stock and serialized inventory units are created dynamically by Owner and Staff (no mock stock seeded)

    // Seed sample Udhar Khata repayments & active balance entries
    const sampleCustDue = await client.query(`
      SELECT id, full_name, phone FROM mrh_customers LIMIT 3;
    `);

    if (sampleCustDue.rows.length > 0) {
      const c1 = sampleCustDue.rows[0];
      const entryCheck = await client.query('SELECT count(*) FROM mrh_customer_ledger WHERE customer_id = $1', [c1.id]);
      if (Number(entryCheck.rows[0].count) === 0) {
        // Give c1 an active Udhar sale of ₹1,450.00
        await client.query(`
          INSERT INTO mrh_customer_ledger (id, customer_id, entry_type, amount_paise, running_balance_paise, reference_type, reference_id, notes, recorded_by)
          VALUES ($1, $2, 'debit', 145000, 145000, 'invoice', 'MRH/26-27/0001', 'Samsung 25W Charger + 9H Glass taken on udhar', 'Mrinmoy Majumdar');
        `, [`led_due_${c1.id}_1`, c1.id]);

        await client.query(`
          UPDATE mrh_customers 
          SET outstanding_balance_paise = 145000, outstanding_balance = 1450.00
          WHERE id = $1;
        `, [c1.id]);
      }
    }

    // Initial Day Shift
    const shiftCheck = await client.query(`SELECT count(*) FROM mrh_staff_shifts;`);
    if (Number(shiftCheck.rows[0].count) === 0) {
      await client.query(`
        INSERT INTO mrh_staff_shifts (id, staff_id, staff_name, opened_at, opening_cash_drawer_paise, expected_cash_drawer_paise, status)
        VALUES ('shift_initial_today', 'staff_1795090019016_j5zop', 'Mrinmoy Majumdar', NOW() - INTERVAL '4 hours', 250000, 250000, 'open');
      `);
    }

    await client.query('COMMIT');
    console.log('✅ CRM Material Design 3 Schema Migration & Seeding completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ CRM Schema Migration failed:', err);
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  runCrmMigration().then(() => pool.end());
}

module.exports = { runCrmMigration };
