-- ============================================================
--  003_views.sql  — Dashboard analytics views + Realtime
--  Run AFTER 002_rls.sql
-- ============================================================

CREATE OR REPLACE VIEW public.v_today_sales AS
SELECT
  COUNT(*)                       AS bill_count,
  COALESCE(SUM(total_amount), 0) AS revenue
FROM public.bills
WHERE created_at::DATE = CURRENT_DATE;

CREATE OR REPLACE VIEW public.v_monthly_sales AS
SELECT
  DATE_TRUNC('month', created_at) AS month,
  COUNT(*)                         AS bill_count,
  SUM(total_amount)                AS revenue
FROM public.bills
WHERE created_at >= NOW() - INTERVAL '12 months'
GROUP BY 1
ORDER BY 1 DESC;

CREATE OR REPLACE VIEW public.v_category_sales AS
SELECT
  p.category,
  SUM(bi.quantity)   AS units_sold,
  SUM(bi.line_total) AS revenue
FROM public.bill_items bi
JOIN public.products p ON p.id = bi.product_id
GROUP BY p.category
ORDER BY revenue DESC;

CREATE OR REPLACE VIEW public.v_top_products AS
SELECT
  p.id, p.name, p.category,
  SUM(bi.quantity)   AS units_sold,
  SUM(bi.line_total) AS revenue
FROM public.bill_items bi
JOIN public.products p ON p.id = bi.product_id
GROUP BY p.id, p.name, p.category
ORDER BY units_sold DESC
LIMIT 10;

CREATE OR REPLACE VIEW public.v_low_stock AS
SELECT id, name, category, quantity, low_stock_threshold
FROM public.products
WHERE is_active = TRUE
  AND quantity <= low_stock_threshold
ORDER BY quantity ASC;

CREATE OR REPLACE VIEW public.v_vendor_performance AS
SELECT
  v.id,
  v.name AS vendor_name,
  COUNT(DISTINCT bi.bill_id) AS bills_contributed,
  SUM(bi.line_total)         AS revenue
FROM public.bill_items bi
JOIN public.products p ON p.id = bi.product_id
JOIN public.vendors  v ON v.id = p.vendor_id
GROUP BY v.id, v.name
ORDER BY revenue DESC;

-- ── Realtime publications ─────────────────────────────────────
BEGIN;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.bills;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.bill_items;
COMMIT;
