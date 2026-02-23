import QRCode from 'qrcode';
import { supabase } from './supabaseClient';

/**
 * Generates a QR PNG for the given productId, uploads it to Supabase Storage,
 * and returns the public URL.
 * The QR code encodes a JSON payload: { productId, type: 'vms-product' }
 * so the scanner can verify it's a valid VMS product QR.
 * @param {string} productId - UUID of the product
 * @returns {Promise<string>} Public URL of the uploaded QR image
 */
export async function generateAndUploadQR(productId) {
    // 1. Encode product data as JSON in QR
    const qrPayload = JSON.stringify({
        type: 'vms-product',
        productId: productId,
    });

    const dataUrl = await QRCode.toDataURL(qrPayload, {
        width: 400,
        margin: 2,
        color: { dark: '#14532d', light: '#ffffff' },
        errorCorrectionLevel: 'H',
    });

    // 2. Convert data URL → Blob
    const res = await fetch(dataUrl);
    const blob = await res.blob();

    // 3. Upload to Supabase Storage
    const filePath = `${productId}.png`;
    const { error } = await supabase.storage
        .from('qr-codes')
        .upload(filePath, blob, { contentType: 'image/png', upsert: true });

    if (error) throw error;

    // 4. Get public URL
    const { data } = supabase.storage.from('qr-codes').getPublicUrl(filePath);
    return data.publicUrl;
}

/**
 * Generate a QR code as a data URL (no upload, for display only).
 * @param {string} productId
 * @returns {Promise<string>} data URL of the QR PNG
 */
export async function generateQRDataUrl(productId) {
    const qrPayload = JSON.stringify({
        type: 'vms-product',
        productId: productId,
    });

    return QRCode.toDataURL(qrPayload, {
        width: 400,
        margin: 2,
        color: { dark: '#14532d', light: '#ffffff' },
        errorCorrectionLevel: 'H',
    });
}

/**
 * Parse a scanned QR code string and extract the product ID.
 * Handles both new JSON format and legacy plain-text product ID format.
 * @param {string} scannedText - The raw text decoded from a QR code
 * @returns {{ productId: string, valid: boolean }}
 */
export function parseQRCode(scannedText) {
    try {
        const parsed = JSON.parse(scannedText);
        if (parsed.type === 'vms-product' && parsed.productId) {
            return { productId: parsed.productId, valid: true };
        }
        return { productId: null, valid: false };
    } catch {
        // Legacy fallback: treat the raw text as a product UUID
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (uuidRegex.test(scannedText.trim())) {
            return { productId: scannedText.trim(), valid: true };
        }
        return { productId: null, valid: false };
    }
}
