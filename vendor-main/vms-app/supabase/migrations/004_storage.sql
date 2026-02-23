-- ============================================================
--  004_storage.sql  — Storage buckets + policies
--  Run in: Supabase Dashboard > SQL Editor
-- ============================================================

-- QR code images (public read)
INSERT INTO storage.buckets (id, name, public)
VALUES ('qr-codes', 'qr-codes', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY qr_public_read ON storage.objects FOR SELECT
  USING (bucket_id = 'qr-codes');

CREATE POLICY qr_owner_upload ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'qr-codes'
    AND auth.uid() IS NOT NULL
    AND public.user_role() = 'owner'
  );

CREATE POLICY qr_owner_update ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'qr-codes'
    AND auth.uid() IS NOT NULL
    AND public.user_role() = 'owner'
  );

-- PDF invoices (private — auth only)
INSERT INTO storage.buckets (id, name, public)
VALUES ('invoices', 'invoices', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY invoices_auth_read ON storage.objects FOR SELECT
  USING (bucket_id = 'invoices' AND auth.uid() IS NOT NULL);

CREATE POLICY invoices_insert ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'invoices' AND auth.uid() IS NOT NULL);

CREATE POLICY invoices_update ON storage.objects FOR UPDATE
  USING (bucket_id = 'invoices' AND auth.uid() IS NOT NULL);
