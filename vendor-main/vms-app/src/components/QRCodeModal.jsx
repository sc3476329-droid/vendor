import { useState, useEffect } from 'react';
import { X, Download, Printer, QrCode, Loader2 } from 'lucide-react';
import { generateQRDataUrl } from '../lib/qrGenerator';

/**
 * Modal to display a product's QR code with download and print options.
 */
export default function QRCodeModal({ product, onClose }) {
    const [qrDataUrl, setQrDataUrl] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        generateQRDataUrl(product.id).then(url => {
            setQrDataUrl(url);
            setLoading(false);
        });
    }, [product.id]);

    function handleDownload() {
        if (!qrDataUrl) return;
        const link = document.createElement('a');
        link.href = qrDataUrl;
        link.download = `QR-${product.name.replace(/\s+/g, '-')}-${product.id.slice(0, 8)}.png`;
        link.click();
    }

    function handlePrint() {
        if (!qrDataUrl) return;
        const win = window.open('', '_blank');
        win.document.write(`
            <html>
                <head><title>QR Code — ${product.name}</title></head>
                <body style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif;">
                    <h2>${product.name}</h2>
                    <img src="${qrDataUrl}" style="width:300px;height:300px;" />
                    <p style="color:#888;font-size:14px;margin-top:8px;">Product ID: ${product.id}</p>
                    <p style="color:#888;font-size:13px;">₹${Number(product.price).toFixed(2)} · ${product.category}</p>
                </body>
            </html>
        `);
        win.document.close();
        win.print();
    }

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 50,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)', padding: 16,
        }}>
            <div className="dash-card animate-fade-in" style={{
                width: '100%', maxWidth: 400, padding: 28, position: 'relative', textAlign: 'center',
            }}>
                {/* Close */}
                <button onClick={onClose} style={{
                    position: 'absolute', top: 16, right: 16, background: 'none', border: 'none',
                    color: '#9ca3af', cursor: 'pointer', transition: 'color 0.2s',
                }}><X size={20} /></button>

                {/* Header */}
                <div style={{
                    width: 48, height: 48, borderRadius: 12,
                    background: 'linear-gradient(135deg, #16a34a, #15803d)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 16px',
                }}>
                    <QrCode size={24} style={{ color: '#fff' }} />
                </div>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', margin: '0 0 4px' }}>
                    {product.name}
                </h2>
                <p style={{ fontSize: 13, color: '#9ca3af', margin: '0 0 20px' }}>
                    ₹{Number(product.price).toFixed(2)} · {product.category}
                </p>

                {/* QR Image */}
                <div style={{
                    background: '#fff',
                    border: '2px solid #e5e7eb',
                    borderRadius: 16,
                    padding: 20,
                    marginBottom: 20,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: 280,
                }}>
                    {loading ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                            <Loader2 size={32} style={{ color: '#16a34a', animation: 'spin 1s linear infinite' }} />
                            <p style={{ fontSize: 13, color: '#9ca3af' }}>Generating QR Code…</p>
                        </div>
                    ) : (
                        <img
                            src={qrDataUrl}
                            alt={`QR Code for ${product.name}`}
                            style={{ width: 240, height: 240, imageRendering: 'pixelated' }}
                        />
                    )}
                </div>

                {/* Product ID */}
                <div style={{
                    background: '#f9fafb',
                    border: '1px solid #e5e7eb',
                    borderRadius: 10,
                    padding: '8px 14px',
                    marginBottom: 20,
                    fontSize: 11,
                    fontFamily: 'monospace',
                    color: '#6b7280',
                    wordBreak: 'break-all',
                }}>
                    ID: {product.id}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 10 }}>
                    <button onClick={handleDownload} className="btn-primary" style={{
                        flex: 1, justifyContent: 'center', padding: '12px 16px',
                    }}>
                        <Download size={16} /> Download
                    </button>
                    <button onClick={handlePrint} className="btn-outline" style={{
                        flex: 1, justifyContent: 'center', padding: '12px 16px',
                    }}>
                        <Printer size={16} /> Print
                    </button>
                </div>
            </div>
        </div>
    );
}
