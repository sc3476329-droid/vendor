-- ============================================================
--  001_schema.sql  — Tables, triggers, indexes
--  Run in: Supabase Dashboard > SQL Editor
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── TABLE: users ─────────────────────────────────────────────
CREATE TABLE public.users (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT        NOT NULL,
  email       TEXT        NOT NULL UNIQUE,
  role        TEXT        NOT NULL DEFAULT 'staff'
                          CHECK (role IN ('owner', 'staff')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.users (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'staff')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ── TABLE: vendors ────────────────────────────────────────────
CREATE TABLE public.vendors (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT        NOT NULL,
  contact     TEXT        NOT NULL,
  address     TEXT,
  created_by  UUID        NOT NULL REFERENCES public.users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── TABLE: products ───────────────────────────────────────────
CREATE TABLE public.products (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                TEXT           NOT NULL,
  category            TEXT           NOT NULL,
  price               NUMERIC(10,2)  NOT NULL CHECK (price >= 0),
  quantity            INTEGER        NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  low_stock_threshold INTEGER        NOT NULL DEFAULT 5,
  vendor_id           UUID           NOT NULL REFERENCES public.vendors(id),
  qr_code_url         TEXT,
  is_active           BOOLEAN        NOT NULL DEFAULT TRUE,
  created_by          UUID           NOT NULL REFERENCES public.users(id),
  created_at          TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_low_stock ON public.products (quantity) WHERE is_active = TRUE;
CREATE INDEX idx_products_vendor     ON public.products (vendor_id);

-- ── TABLE: bills ──────────────────────────────────────────────
CREATE SEQUENCE IF NOT EXISTS daily_invoice_seq;

CREATE OR REPLACE FUNCTION public.generate_invoice_number()
RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE
  today    TEXT := TO_CHAR(NOW(), 'YYYYMMDD');
  seq_val  INT;
BEGIN
  PERFORM setval('daily_invoice_seq', 0)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.bills
    WHERE invoice_number LIKE 'INV-' || today || '-%'
  );
  seq_val := nextval('daily_invoice_seq');
  RETURN 'INV-' || today || '-' || LPAD(seq_val::TEXT, 4, '0');
END;
$$;

CREATE TABLE public.bills (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number  TEXT           NOT NULL UNIQUE,
  subtotal        NUMERIC(10,2)  NOT NULL,
  tax_percent     NUMERIC(5,2)   NOT NULL DEFAULT 0,
  tax_amount      NUMERIC(10,2)  NOT NULL,
  total_amount    NUMERIC(10,2)  NOT NULL,
  payment_mode    TEXT           NOT NULL CHECK (payment_mode IN ('cash', 'upi', 'card')),
  invoice_url     TEXT,
  created_by      UUID           NOT NULL REFERENCES public.users(id),
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE INDEX idx_bills_created_by ON public.bills (created_by);
CREATE INDEX idx_bills_created_at ON public.bills (created_at DESC);

-- ── TABLE: bill_items ─────────────────────────────────────────
CREATE TABLE public.bill_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id       UUID           NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
  product_id    UUID           NOT NULL REFERENCES public.products(id),
  product_name  TEXT           NOT NULL,
  unit_price    NUMERIC(10,2)  NOT NULL,
  quantity      INTEGER        NOT NULL CHECK (quantity > 0),
  line_total    NUMERIC(10,2)  GENERATED ALWAYS AS (unit_price * quantity) STORED
);

CREATE INDEX idx_bill_items_bill    ON public.bill_items (bill_id);
CREATE INDEX idx_bill_items_product ON public.bill_items (product_id);

-- Stock decrement trigger
CREATE OR REPLACE FUNCTION public.decrement_stock()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.products
  SET    quantity = quantity - NEW.quantity
  WHERE  id = NEW.product_id
  AND    quantity >= NEW.quantity;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Insufficient stock for product %', NEW.product_id;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_decrement_stock
  AFTER INSERT ON public.bill_items
  FOR EACH ROW EXECUTE PROCEDURE public.decrement_stock();
