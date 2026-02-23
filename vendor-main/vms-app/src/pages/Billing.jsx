import { useState, useEffect } from 'react';
import { supabase, IS_MOCK } from '../lib/supabaseClient';
import { MOCK_PRODUCTS } from '../lib/mockData';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import CartItem from '../components/CartItem';
import InvoiceModal from '../components/InvoiceModal';
import QRScannerComponent from '../components/QRScanner';
import { formatCurrency } from '../utils/formatCurrency';
import { parseQRCode } from '../lib/qrGenerator';
import { Camera, CameraOff, ShoppingCart, CreditCard, Search, Plus, QrCode, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

const TAX_PERCENT = 18;

export default function Billing() {
    const { profile } = useAuth();
    const { items, subtotal, paymentMode, setPaymentMode, addItem, clearCart } = useCart();
    const [scannerOpen, setScannerOpen] = useState(false);
    const [scannerKey, setScannerKey] = useState(0); // forces re-mount of scanner
    const [checkingOut, setCheckingOut] = useState(false);
    const [invoiceData, setInvoiceData] = useState(null);
    const [productSearch, setProductSearch] = useState('');
    const [allProducts, setAllProducts] = useState(IS_MOCK ? MOCK_PRODUCTS : []);
    const [lastScannedProduct, setLastScannedProduct] = useState(null);

    // Fetch products for browsing (both mock and Supabase)
    useEffect(() => {
        if (IS_MOCK) return;
        supabase.from('products').select('*').eq('is_active', true)
            .order('name').then(({ data, error }) => {
                if (!error && data) setAllProducts(data);
            });
    }, []);

    function toggleScanner() {
        if (scannerOpen) {
            setScannerOpen(false);
        } else {
            setScannerKey(k => k + 1); // force fresh instance
            setScannerOpen(true);
        }
    }

    const browseProducts = allProducts.filter(p =>
        p.is_active && p.name.toLowerCase().includes(productSearch.toLowerCase())
    );

    async function handleScan(text) {
        const { productId, valid } = parseQRCode(text);

        if (!valid) {
            toast.error('Invalid QR code — not a VMS product');
            return;
        }

        if (IS_MOCK) {
            const lookup = MOCK_PRODUCTS.find(p => p.id === productId);
            if (!lookup) { toast.error('Product not found'); return; }
            if (lookup.quantity === 0) { toast.error(`${lookup.name} is out of stock!`); return; }
            addItem(lookup);
            setLastScannedProduct(lookup);
            toast.success(`Added: ${lookup.name}`);
            return;
        }

        const { data: product, error } = await supabase
            .from('products').select('*').eq('id', productId).eq('is_active', true).single();
        if (error || !product) { toast.error('Product not found or inactive'); return; }
        if (product.quantity === 0) { toast.error(`${product.name} is out of stock!`); return; }
        addItem(product);
        setLastScannedProduct(product);
        toast.success(`✅ Scanned: ${product.name} — ₹${Number(product.price).toFixed(2)}`);
    }

    function addBrowsedProduct(product) {
        if (product.quantity === 0) { toast.error(`${product.name} is out of stock!`); return; }
        addItem(product);
        toast.success(`Added: ${product.name}`);
    }

    async function handleCheckout() {
        if (items.length === 0) { toast.error('Cart is empty'); return; }
        setCheckingOut(true);
        try {
            const taxAmount = (subtotal * TAX_PERCENT) / 100;
            const totalAmount = subtotal + taxAmount;
            const invNum = `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(Math.floor(Math.random() * 9999)).padStart(4, '0')}`;

            if (IS_MOCK) {
                await new Promise(r => setTimeout(r, 800));
                const mockBill = {
                    id: `bill-${Date.now()}`, invoice_number: invNum,
                    subtotal, tax_percent: TAX_PERCENT, tax_amount: taxAmount,
                    total_amount: totalAmount, payment_mode: paymentMode,
                    created_at: new Date().toISOString(), created_by: profile.id,
                };
                const mockItems = items.map(i => ({
                    product_id: i.id, product_name: i.name,
                    unit_price: i.price, quantity: i.cartQty, line_total: i.price * i.cartQty,
                }));
                setInvoiceData({ bill: mockBill, items: mockItems, url: null });
                clearCart();
                setScannerOpen(false);
                setLastScannedProduct(null);
                toast.success('Checkout complete! (Demo)');
                return;
            }

            const { data: bill, error: billErr } = await supabase.from('bills').insert({
                invoice_number: invNum, subtotal, tax_percent: TAX_PERCENT,
                tax_amount: taxAmount, total_amount: totalAmount,
                payment_mode: paymentMode, created_by: profile.id,
            }).select().single();
            if (billErr) throw billErr;

            const billItems = items.map(i => ({
                bill_id: bill.id, product_id: i.id, product_name: i.name,
                unit_price: i.price, quantity: i.cartQty,
            }));
            const { error: itemErr } = await supabase.from('bill_items').insert(billItems);
            if (itemErr) throw itemErr;

            // Generate invoice PDF
            try {
                const { generateAndUploadInvoice } = await import('../lib/invoiceGenerator');
                const invoiceUrl = await generateAndUploadInvoice(bill, billItems.map(bi => ({
                    ...bi, line_total: bi.unit_price * bi.quantity,
                })));
                await supabase.from('bills').update({ invoice_url: invoiceUrl }).eq('id', bill.id);
                setInvoiceData({ bill, items: billItems.map(bi => ({ ...bi, line_total: bi.unit_price * bi.quantity })), url: invoiceUrl });
            } catch (invoiceErr) {
                console.error('Invoice generation failed:', invoiceErr);
                setInvoiceData({ bill, items: billItems.map(bi => ({ ...bi, line_total: bi.unit_price * bi.quantity })), url: null });
            }

            clearCart();
            setScannerOpen(false);
            setLastScannedProduct(null);

            // Refresh products to reflect updated stock
            const { data: updatedProducts } = await supabase.from('products').select('*').eq('is_active', true).order('name');
            if (updatedProducts) setAllProducts(updatedProducts);

            toast.success('Sale recorded! Products marked as sold. 🎉');
        } catch (err) {
            toast.error(err.message || 'Checkout failed');
        } finally {
            setCheckingOut(false);
        }
    }

    const taxAmount = (subtotal * TAX_PERCENT) / 100;
    const totalAmount = subtotal + taxAmount;

    return (
        <div style={{ padding: 24, minHeight: '100vh', background: '#f5f6fa' }}>
            {/* Header */}
            <div style={{ marginBottom: 24 }}>
                <h2 style={{ fontSize: 28, fontWeight: 800, color: '#111827', margin: 0 }}>Billing / POS</h2>
                <p style={{ fontSize: 14, color: '#9ca3af', marginTop: 4 }}>
                    Scan QR codes or browse products to add to cart, then checkout to record the sale
                </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr', gap: 20 }}>
                {/* Left panel (3 cols) */}
                <div style={{ gridColumn: 'span 3', display: 'flex', flexDirection: 'column', gap: 16 }}>

                    {/* Scanner Controls */}
                    <div style={{ display: 'flex', gap: 12 }}>
                        <button onClick={toggleScanner}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 8, padding: '12px 20px',
                                borderRadius: 12, fontWeight: 600, fontSize: 14, border: 'none',
                                background: scannerOpen
                                    ? '#dc2626'
                                    : 'linear-gradient(135deg, #16a34a, #15803d)',
                                color: '#fff', cursor: 'pointer',
                                boxShadow: scannerOpen ? 'none' : '0 4px 12px rgba(22,163,74,0.3)',
                                transition: 'all 0.2s',
                                fontFamily: 'Inter, sans-serif',
                            }}>
                            {scannerOpen ? <><CameraOff size={18} /> Close Scanner</> : <><Camera size={18} /> Scan QR Code</>}
                        </button>

                        {lastScannedProduct && (
                            <div className="animate-fade-in" style={{
                                display: 'flex', alignItems: 'center', gap: 8,
                                padding: '8px 16px', borderRadius: 10,
                                background: '#f0fdf4', border: '1px solid #bbf7d0',
                            }}>
                                <CheckCircle2 size={16} style={{ color: '#16a34a' }} />
                                <span style={{ fontSize: 13, color: '#15803d', fontWeight: 600 }}>
                                    Last: {lastScannedProduct.name}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* QR Scanner */}
                    {scannerOpen && (
                        <div className="dash-card animate-fade-in" style={{ padding: 16 }}>
                            <QRScannerComponent key={scannerKey} onScan={handleScan} onError={(msg) => { if (msg) toast.error(msg); }} />
                        </div>
                    )}

                    {/* Product Browser */}
                    <div className="dash-card" style={{ padding: 20 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <QrCode size={16} style={{ color: '#16a34a' }} />
                                <h3 style={{ fontSize: 15, fontWeight: 700, color: '#111827', margin: 0 }}>Browse Products</h3>
                            </div>
                            <span style={{ fontSize: 12, color: '#9ca3af' }}>{browseProducts.length} available</span>
                        </div>
                        <div style={{ position: 'relative', marginBottom: 12 }}>
                            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                            <input value={productSearch} onChange={e => setProductSearch(e.target.value)}
                                style={{
                                    width: '100%', background: '#f9fafb', border: '1px solid #e5e7eb',
                                    borderRadius: 12, padding: '8px 16px 8px 32px', color: '#111827',
                                    fontSize: 13, outline: 'none', fontFamily: 'Inter, sans-serif',
                                }}
                                placeholder="Search products…"
                                onFocus={e => e.target.style.borderColor = '#16a34a'}
                                onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, maxHeight: 260, overflowY: 'auto' }}>
                            {browseProducts.length === 0 ? (
                                <p style={{ gridColumn: 'span 2', textAlign: 'center', color: '#9ca3af', padding: 20, fontSize: 13 }}>
                                    No products found
                                </p>
                            ) : browseProducts.map(p => {
                                const isLow = p.quantity <= (p.low_stock_threshold || 5);
                                const isOut = p.quantity === 0;
                                return (
                                    <button key={p.id} onClick={() => addBrowsedProduct(p)}
                                        disabled={isOut}
                                        style={{
                                            display: 'flex', alignItems: 'flex-start', gap: 10,
                                            padding: 12, borderRadius: 12, background: isOut ? '#f9fafb' : '#fff',
                                            border: isOut ? '1px solid #e5e7eb' : '1px solid #e5e7eb',
                                            cursor: isOut ? 'not-allowed' : 'pointer',
                                            textAlign: 'left', transition: 'all 0.2s', fontFamily: 'Inter, sans-serif',
                                            opacity: isOut ? 0.5 : 1,
                                        }}
                                        onMouseEnter={e => { if (!isOut) { e.currentTarget.style.borderColor = '#16a34a'; e.currentTarget.style.background = '#f0fdf4'; } }}
                                        onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.background = isOut ? '#f9fafb' : '#fff'; }}>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <p style={{ fontSize: 13, fontWeight: 600, color: '#111827', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</p>
                                            <p style={{ fontSize: 12, color: '#16a34a', fontWeight: 600, margin: '2px 0 0' }}>₹{Number(p.price).toFixed(2)}</p>
                                            <p style={{ fontSize: 11, color: isOut ? '#dc2626' : isLow ? '#f59e0b' : '#9ca3af', margin: '2px 0 0' }}>
                                                {isOut ? 'Out of stock' : `${p.quantity} in stock`}
                                            </p>
                                        </div>
                                        <Plus size={16} style={{ color: isOut ? '#d1d5db' : '#9ca3af', flexShrink: 0, marginTop: 2 }} />
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Cart */}
                    <div className="dash-card" style={{ padding: 20 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                            <ShoppingCart size={18} style={{ color: '#16a34a' }} />
                            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#111827', margin: 0 }}>
                                Cart ({items.length} item{items.length !== 1 ? 's' : ''})
                            </h3>
                        </div>
                        {items.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '32px 0' }}>
                                <QrCode size={32} style={{ color: '#d1d5db', margin: '0 auto 12px', display: 'block' }} />
                                <p style={{ color: '#9ca3af', fontSize: 14, margin: 0 }}>
                                    Scan a QR code or click a product to add it here
                                </p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 280, overflowY: 'auto' }}>
                                {items.map(item => <CartItem key={item.id} item={item} />)}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right: Summary (2 cols) */}
                <div style={{ gridColumn: 'span 2' }}>
                    <div className="dash-card" style={{ padding: 24, position: 'sticky', top: 24 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#111827', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
                            <CreditCard size={18} style={{ color: '#16a34a' }} /> Payment Summary
                        </h3>
                        <div style={{ fontSize: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6b7280' }}>
                                <span>Subtotal</span><span>{formatCurrency(subtotal)}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6b7280' }}>
                                <span>GST ({TAX_PERCENT}%)</span><span>{formatCurrency(taxAmount)}</span>
                            </div>
                            <div style={{
                                display: 'flex', justifyContent: 'space-between', fontWeight: 700,
                                fontSize: 16, color: '#111827', borderTop: '1px solid #e5e7eb', paddingTop: 12, marginTop: 4,
                            }}>
                                <span>Total</span><span style={{ color: '#16a34a' }}>{formatCurrency(totalAmount)}</span>
                            </div>
                        </div>

                        {/* Payment method */}
                        <div style={{ marginTop: 20 }}>
                            <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9ca3af', marginBottom: 8 }}>
                                Payment Method
                            </p>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                                {['cash', 'upi', 'card'].map(mode => (
                                    <button key={mode} onClick={() => setPaymentMode(mode)}
                                        style={{
                                            padding: '10px 0', borderRadius: 10, textTransform: 'capitalize',
                                            fontSize: 14, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
                                            border: paymentMode === mode ? '2px solid #16a34a' : '1px solid #e5e7eb',
                                            background: paymentMode === mode ? '#f0fdf4' : '#fff',
                                            color: paymentMode === mode ? '#15803d' : '#6b7280',
                                            fontFamily: 'Inter, sans-serif',
                                        }}>
                                        {mode}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Info about scan-to-sell */}
                        <div style={{
                            marginTop: 16, padding: '12px 14px', borderRadius: 10,
                            background: '#f0fdf4', border: '1px solid #bbf7d0',
                        }}>
                            <p style={{ fontSize: 12, color: '#15803d', margin: 0, lineHeight: 1.5 }}>
                                <strong>📱 Scan to Sell:</strong> When you scan a QR code and checkout,
                                the product stock is automatically decremented and the sale appears on the Dashboard.
                            </p>
                        </div>

                        {/* Checkout button */}
                        <button onClick={handleCheckout} disabled={checkingOut || items.length === 0}
                            style={{
                                width: '100%', padding: '14px 20px', borderRadius: 12, border: 'none',
                                background: (checkingOut || items.length === 0) ? '#d1d5db' : 'linear-gradient(135deg, #16a34a, #15803d)',
                                color: '#fff', fontWeight: 700, fontSize: 14, cursor: (checkingOut || items.length === 0) ? 'not-allowed' : 'pointer',
                                transition: 'all 0.2s', marginTop: 20,
                                boxShadow: (checkingOut || items.length === 0) ? 'none' : '0 4px 12px rgba(22,163,74,0.3)',
                                fontFamily: 'Inter, sans-serif',
                            }}>
                            {checkingOut ? 'Processing…' : `Checkout · ${formatCurrency(totalAmount)}`}
                        </button>
                    </div>
                </div>
            </div>

            {invoiceData && (
                <InvoiceModal
                    bill={invoiceData.bill} items={invoiceData.items}
                    invoiceUrl={invoiceData.url} onClose={() => setInvoiceData(null)}
                />
            )}
        </div>
    );
}
