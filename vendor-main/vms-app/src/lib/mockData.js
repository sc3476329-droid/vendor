// ── Mock data for demo/development mode (no Supabase needed) ──

export const MOCK_USER = {
    id: 'mock-owner-001',
    email: 'owner@vms.demo',
};

export const MOCK_PROFILE = {
    id: 'mock-owner-001',
    name: 'Demo Owner',
    email: 'owner@vms.demo',
    role: 'owner',
};

export const MOCK_VENDORS = [
    { id: 'v1', name: 'Fresh Farms Co.', contact: '+91-9876543210', address: 'Mumbai, MH', created_by: 'mock-owner-001', created_at: new Date().toISOString() },
    { id: 'v2', name: 'TechGoods Ltd.', contact: '+91-9123456789', address: 'Pune, MH', created_by: 'mock-owner-001', created_at: new Date().toISOString() },
    { id: 'v3', name: 'Daily Essentials', contact: '+91-9988776655', address: 'Delhi, DL', created_by: 'mock-owner-001', created_at: new Date().toISOString() },
];

export const MOCK_PRODUCTS = [
    { id: 'p1', name: 'Whole Milk 1L', category: 'Dairy', price: 55, quantity: 120, low_stock_threshold: 10, vendor_id: 'v1', qr_code_url: null, is_active: true, created_at: new Date().toISOString(), vendors: { name: 'Fresh Farms Co.' } },
    { id: 'p2', name: 'Basmati Rice 5Kg', category: 'Grains', price: 285, quantity: 40, low_stock_threshold: 5, vendor_id: 'v1', qr_code_url: null, is_active: true, created_at: new Date().toISOString(), vendors: { name: 'Fresh Farms Co.' } },
    { id: 'p3', name: 'Wireless Mouse', category: 'Electronics', price: 599, quantity: 4, low_stock_threshold: 5, vendor_id: 'v2', qr_code_url: null, is_active: true, created_at: new Date().toISOString(), vendors: { name: 'TechGoods Ltd.' } },
    { id: 'p4', name: 'Hand Sanitiser', category: 'Healthcare', price: 89, quantity: 60, low_stock_threshold: 10, vendor_id: 'v3', qr_code_url: null, is_active: true, created_at: new Date().toISOString(), vendors: { name: 'Daily Essentials' } },
    { id: 'p5', name: 'Organic Honey', category: 'Grocery', price: 349, quantity: 3, low_stock_threshold: 5, vendor_id: 'v1', qr_code_url: null, is_active: true, created_at: new Date().toISOString(), vendors: { name: 'Fresh Farms Co.' } },
    { id: 'p6', name: 'USB-C Cable 2m', category: 'Electronics', price: 199, quantity: 25, low_stock_threshold: 5, vendor_id: 'v2', qr_code_url: null, is_active: true, created_at: new Date().toISOString(), vendors: { name: 'TechGoods Ltd.' } },
];

export const MOCK_BILLS = [
    { id: 'b1', invoice_number: 'INV-20260223-0001', subtotal: 999, tax_percent: 18, tax_amount: 179.82, total_amount: 1178.82, payment_mode: 'upi', invoice_url: null, created_by: 'mock-owner-001', created_at: new Date(Date.now() - 3600000).toISOString() },
    { id: 'b2', invoice_number: 'INV-20260223-0002', subtotal: 570, tax_percent: 18, tax_amount: 102.6, total_amount: 672.6, payment_mode: 'cash', invoice_url: null, created_by: 'mock-owner-001', created_at: new Date(Date.now() - 7200000).toISOString() },
    { id: 'b3', invoice_number: 'INV-20260222-0001', subtotal: 1196, tax_percent: 18, tax_amount: 215.28, total_amount: 1411.28, payment_mode: 'card', invoice_url: null, created_by: 'mock-owner-001', created_at: new Date(Date.now() - 86400000).toISOString() },
];

export const MOCK_BILL_ITEMS = [
    { id: 'bi1', bill_id: 'b1', product_id: 'p3', product_name: 'Wireless Mouse', unit_price: 599, quantity: 1, line_total: 599 },
    { id: 'bi2', bill_id: 'b1', product_id: 'p4', product_name: 'Hand Sanitiser', unit_price: 89, quantity: 2, line_total: 178 },
    { id: 'bi3', bill_id: 'b1', product_id: 'p6', product_name: 'USB-C Cable 2m', unit_price: 199, quantity: 1, line_total: 199 },
    { id: 'bi4', bill_id: 'b2', product_id: 'p1', product_name: 'Whole Milk 1L', unit_price: 55, quantity: 2, line_total: 110 },
    { id: 'bi5', bill_id: 'b2', product_id: 'p2', product_name: 'Basmati Rice 5Kg', unit_price: 285, quantity: 1, line_total: 285 },
    { id: 'bi6', bill_id: 'b2', product_id: 'p4', product_name: 'Hand Sanitiser', unit_price: 89, quantity: 2, line_total: 178 },
];

export const MOCK_DASHBOARD = {
    todaySales: { bill_count: 2, revenue: 1851.42 },
    monthlySales: [
        { month: 'Sep 25', revenue: 18400, bills: 32 },
        { month: 'Oct 25', revenue: 24100, bills: 41 },
        { month: 'Nov 25', revenue: 31500, bills: 58 },
        { month: 'Dec 25', revenue: 42300, bills: 74 },
        { month: 'Jan 26', revenue: 38700, bills: 63 },
        { month: 'Feb 26', revenue: 22100, bills: 38 },
    ],
    categorySales: [
        { name: 'Electronics', value: 18200 },
        { name: 'Dairy', value: 9800 },
        { name: 'Grains', value: 7600 },
        { name: 'Healthcare', value: 5400 },
        { name: 'Grocery', value: 4200 },
    ],
    topProducts: [
        { id: 'p3', name: 'Wireless Mouse', category: 'Electronics', units_sold: 34, revenue: 20366 },
        { id: 'p2', name: 'Basmati Rice 5Kg', category: 'Grains', units_sold: 28, revenue: 7980 },
        { id: 'p4', name: 'Hand Sanitiser', category: 'Healthcare', units_sold: 61, revenue: 5429 },
        { id: 'p1', name: 'Whole Milk 1L', category: 'Dairy', units_sold: 178, revenue: 9790 },
        { id: 'p6', name: 'USB-C Cable 2m', category: 'Electronics', units_sold: 20, revenue: 3980 },
    ],
    lowStock: MOCK_PRODUCTS.filter(p => p.quantity <= p.low_stock_threshold),
};
