-- ============================================================
--  002_rls.sql  — Row-Level Security enable + all policies
--  Run AFTER 001_schema.sql
-- ============================================================

ALTER TABLE public.users      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_items ENABLE ROW LEVEL SECURITY;

-- Role helper (avoids repeated subqueries in every policy)
CREATE OR REPLACE FUNCTION public.user_role()
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

-- ── users ─────────────────────────────────────────────────────
CREATE POLICY users_select ON public.users FOR SELECT
  USING (auth.uid() = id OR public.user_role() = 'owner');

CREATE POLICY users_update ON public.users FOR UPDATE
  USING (auth.uid() = id);

-- ── vendors ───────────────────────────────────────────────────
CREATE POLICY vendors_select ON public.vendors FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY vendors_insert ON public.vendors FOR INSERT
  WITH CHECK (public.user_role() = 'owner');

CREATE POLICY vendors_update ON public.vendors FOR UPDATE
  USING (public.user_role() = 'owner');

CREATE POLICY vendors_delete ON public.vendors FOR DELETE
  USING (public.user_role() = 'owner');

-- ── products ──────────────────────────────────────────────────
CREATE POLICY products_select ON public.products FOR SELECT
  USING (auth.uid() IS NOT NULL AND is_active = TRUE);

CREATE POLICY products_insert ON public.products FOR INSERT
  WITH CHECK (public.user_role() = 'owner');

CREATE POLICY products_update ON public.products FOR UPDATE
  USING (public.user_role() = 'owner');

CREATE POLICY products_delete ON public.products FOR DELETE
  USING (public.user_role() = 'owner');

-- ── bills ─────────────────────────────────────────────────────
CREATE POLICY bills_select ON public.bills FOR SELECT
  USING (created_by = auth.uid() OR public.user_role() = 'owner');

CREATE POLICY bills_insert ON public.bills FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY bills_update ON public.bills FOR UPDATE
  USING (auth.uid() IS NOT NULL);

-- ── bill_items ────────────────────────────────────────────────
CREATE POLICY bill_items_select ON public.bill_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.bills b
      WHERE b.id = bill_id
        AND (b.created_by = auth.uid() OR public.user_role() = 'owner')
    )
  );

CREATE POLICY bill_items_insert ON public.bill_items FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);
