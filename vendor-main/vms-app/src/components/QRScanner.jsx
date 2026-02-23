import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, Upload, AlertCircle } from 'lucide-react';

/**
 * QR Scanner component – wraps html5-qrcode camera scanner
 * with file-upload fallback for desktop users.
 */
export default function QRScanner({ onScan, onError }) {
    const scannerRef = useRef(null);
    const containerRef = useRef(null);
    const cooldownRef = useRef(false);
    const mountedRef = useRef(true);
    const [scanCount, setScanCount] = useState(0);
    const [cameraError, setCameraError] = useState(null);
    const [cameraStarted, setCameraStarted] = useState(false);
    const [scanning, setScanning] = useState(false);
    const containerId = 'qr-reader-' + useRef(Date.now()).current;

    function handleDecode(text) {
        if (cooldownRef.current) return;
        cooldownRef.current = true;
        setScanCount(c => c + 1);
        onScan(text);
        setTimeout(() => { cooldownRef.current = false; }, 2000);
    }

    useEffect(() => {
        mountedRef.current = true;
        let scanner = null;

        async function startCamera() {
            // Wait a tick for DOM to be ready
            await new Promise(r => setTimeout(r, 100));
            if (!mountedRef.current) return;

            try {
                scanner = new Html5Qrcode(containerId);
                scannerRef.current = scanner;

                await scanner.start(
                    { facingMode: 'environment' },
                    {
                        fps: 10,
                        qrbox: { width: 250, height: 250 },
                        aspectRatio: 1.0,
                    },
                    (decodedText) => handleDecode(decodedText),
                    () => { } // silent decode errors
                );

                if (mountedRef.current) {
                    setCameraStarted(true);
                    setCameraError(null);
                }
            } catch (err) {
                console.error('Camera start error:', err);
                if (mountedRef.current) {
                    setCameraError(
                        typeof err === 'string' ? err :
                            err?.message || 'Could not access camera. Please allow camera permission or use file upload.'
                    );
                }
            }
        }

        startCamera();

        return () => {
            mountedRef.current = false;
            if (scanner) {
                try {
                    if (scanner.isScanning) {
                        scanner.stop().catch(() => { });
                    }
                    scanner.clear();
                } catch (e) {
                    // ignore cleanup errors
                }
            }
        };
    }, []);

    async function handleFileUpload(e) {
        const file = e.target.files?.[0];
        if (!file) return;

        setScanning(true);
        try {
            // Create a new scanner instance for file scanning
            const fileScanner = new Html5Qrcode('qr-file-scanner-' + Date.now(), /* verbose= */ false);
            const result = await fileScanner.scanFile(file, /* showImage= */ false);
            handleDecode(result);
            fileScanner.clear();
        } catch (err) {
            console.error('File scan error:', err);
            onError?.('Could not detect QR code in the uploaded image');
            // Show a toast-friendly error
            if (typeof err === 'string') {
                onError?.(err);
            }
        } finally {
            setScanning(false);
            e.target.value = ''; // reset file input
        }
    }

    return (
        <div style={{
            width: '100%',
            borderRadius: 16,
            overflow: 'hidden',
            border: '2px solid #dcfce7',
            background: '#fff',
        }}>
            {/* Camera view */}
            <div style={{ position: 'relative', minHeight: 300 }}>
                <div id={containerId} style={{ width: '100%' }} />

                {/* Hidden container for file scanning */}
                <div id={'qr-file-scanner-' + Date.now()} style={{ display: 'none' }} />

                {/* Camera error overlay */}
                {cameraError && (
                    <div style={{
                        position: 'absolute', inset: 0,
                        display: 'flex', flexDirection: 'column',
                        alignItems: 'center', justifyContent: 'center',
                        background: '#f9fafb', padding: 24, textAlign: 'center',
                    }}>
                        <AlertCircle size={36} style={{ color: '#f59e0b', marginBottom: 12 }} />
                        <p style={{ fontSize: 14, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                            Camera Not Available
                        </p>
                        <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 16, maxWidth: 280, lineHeight: 1.5 }}>
                            {cameraError}
                        </p>
                        <p style={{ fontSize: 13, color: '#374151', fontWeight: 500 }}>
                            Use the "Upload QR Image" button below instead ↓
                        </p>
                    </div>
                )}

                {/* Scanning animation overlay */}
                {cameraStarted && !cameraError && (
                    <div style={{
                        position: 'absolute', top: 0, left: 0, right: 0,
                        height: 3,
                        background: 'linear-gradient(90deg, transparent, #16a34a, transparent)',
                        animation: 'qrScanLine 2s ease-in-out infinite',
                        pointerEvents: 'none',
                    }} />
                )}
            </div>

            {/* Bottom bar */}
            <div style={{
                padding: '12px 16px',
                background: '#f0fdf4',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Camera size={16} style={{ color: '#15803d' }} />
                    <p style={{ fontSize: 13, color: '#15803d', margin: 0, fontWeight: 500 }}>
                        {cameraStarted ? 'Point camera at QR code' : cameraError ? 'Camera unavailable' : 'Starting camera…'}
                    </p>
                    {scanCount > 0 && (
                        <span style={{
                            fontSize: 11, fontWeight: 600, color: '#16a34a',
                            background: '#dcfce7', padding: '2px 10px', borderRadius: 20,
                        }}>
                            {scanCount} scanned
                        </span>
                    )}
                </div>

                {/* File upload fallback */}
                <label style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '6px 14px', borderRadius: 8,
                    background: '#fff', border: '1px solid #bbf7d0',
                    color: '#15803d', fontSize: 12, fontWeight: 600,
                    cursor: scanning ? 'wait' : 'pointer',
                    transition: 'all 0.2s',
                    fontFamily: 'Inter, sans-serif',
                    opacity: scanning ? 0.6 : 1,
                }}>
                    <Upload size={14} />
                    {scanning ? 'Scanning…' : 'Upload QR Image'}
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        disabled={scanning}
                        style={{ display: 'none' }}
                    />
                </label>
            </div>

            <style>{`
                @keyframes qrScanLine {
                    0%, 100% { top: 0; opacity: 0; }
                    50% { top: calc(100% - 3px); opacity: 1; }
                }
            `}</style>
        </div>
    );
}
