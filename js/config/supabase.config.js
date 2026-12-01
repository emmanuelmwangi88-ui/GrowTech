/* ============================================================
   js/config/supabase.config.js
   ------------------------------------------------------------------
   PASTE YOUR PROJECT KEYS HERE.

   Supabase dashboard → Project Settings → API:
     * Project URL          → SUPABASE_URL
     * anon / public key    → SUPABASE_ANON_KEY

   Both values are PUBLIC by design: they identify the project, they do not
   grant access. Every table is protected by Row Level Security (see
   supabase/migrations/0002_rls.sql), so the anon key can only do what the
   policies allow.

   NEVER put the service_role key, the M-Pesa secret or the SMS API key in this
   file — those belong in server environment variables (see docs/SUPABASE-SETUP.md).

   While these are empty the app runs in DEMO MODE: everything works, but data
   is stored in this browser's localStorage only.
   ============================================================ */

export const SUPABASE_URL = '';         // e.g. 'https://abcdefghijkl.supabase.co'
export const SUPABASE_ANON_KEY = '';    // e.g. 'eyJhbGciOiJIUzI1NiIsInR5cCI6...'

/** Tables the app reads and writes. Order matters only for readability. */
export const SYNC_TABLES = [
  'settings',
  'varieties',
  'batches',
  'customers',
  'orders',
  'order_items',
  'order_events',
  'tray_loans',
  'tray_deposit_events',
  'customer_requests',
  'payments',
];

/**
 * Which columns are allowed to travel from the browser to each table.
 * Anything not listed here stays local (for example a demo `password` field).
 * This doubles as a guard: a bug in the UI cannot push an unexpected column.
 */
export const COLUMNS = {
  settings: ['id', 'nursery_name', 'nursery_phone', 'nursery_whatsapp', 'nursery_email',
    'loan_period_days', 'low_stock_threshold', 'tray_deposit_per_tray', 'tray_replacement_fee'],
  varieties: ['id', 'name', 'short_name', 'botanical', 'category', 'price_per_tray',
    'price_per_seedling', 'tray_capacity', 'description', 'photo_url', 'growing_notes',
    'is_active', 'sort_order'],
  batches: ['id', 'batch_code', 'variety_id', 'date_sown', 'expected_ready_date',
    'quantity_sown', 'quantity_available', 'status', 'notes'],
  customers: ['id', 'name', 'phone', 'email', 'location', 'notes',
    'sms_updates', 'whatsapp_updates', 'is_demo'],
  orders: ['id', 'public_code', 'customer_id', 'status', 'delivery_location', 'delivery_date',
    'total_amount', 'payment_status', 'channel', 'notes'],
  order_items: ['id', 'order_id', 'variety_id', 'batch_id', 'quantity_trays', 'unit_price', 'quantity'],
  order_events: ['id', 'order_id', 'status', 'note', 'actor'],
  tray_loans: ['id', 'loan_reference', 'order_id', 'customer_id', 'trays_issued', 'trays_damaged',
    'trays_missing', 'date_issued', 'due_date', 'date_returned', 'deposit_amount', 'notes'],
  tray_deposit_events: ['id', 'loan_id', 'customer_id', 'type', 'amount', 'note', 'actor'],
  customer_requests: ['id', 'customer_id', 'order_id', 'type', 'message', 'status',
    'created_by', 'staff_note', 'resolved_by', 'resolved_at'],
  payments: ['id', 'order_id', 'loan_id', 'amount', 'method', 'status', 'mpesa_receipt',
    'mpesa_phone', 'reference'],
};

/**
 * What each role is allowed to pull at boot.
 *   anon      the catalogue and aggregated stock, nothing else
 *   customer  their own records
 *   staff     the whole nursery
 * `profiles` becomes db.users, `variety_stock` becomes db.stock.
 */
export const ROLE_TABLES = {
  anon: ['settings', 'varieties', 'variety_stock'],
  customer: ['settings', 'varieties', 'variety_stock', 'customers', 'orders', 'order_items',
    'order_events', 'tray_loans', 'tray_deposit_events', 'customer_requests'],
  staff: ['settings', 'varieties', 'variety_stock', 'profiles', 'customers', 'batches', 'orders',
    'order_items', 'order_events', 'tray_loans', 'tray_deposit_events', 'customer_requests',
    'payments', 'audit_log'],
};
