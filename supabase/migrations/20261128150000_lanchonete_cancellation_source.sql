ALTER TABLE public.sales ADD COLUMN IF NOT EXISTS cancellation_source text CHECK (cancellation_source IN ('lanchonete', 'usuario'));

CREATE OR REPLACE FUNCTION public.cancel_lanchonete_order(
  p_sale_id UUID,
  p_actor_id UUID,
  p_is_staff BOOLEAN
)
RETURNS TABLE(sale_id UUID, sale_number BIGINT, refunded_amount NUMERIC, new_balance NUMERIC)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_sale public.sales%ROWTYPE;
  v_balance NUMERIC(10, 2);
BEGIN
  IF p_actor_id IS NULL OR p_is_staff IS NULL THEN
    RAISE EXCEPTION 'INVALID_REQUEST' USING ERRCODE = '22023';
  END IF;

  SELECT s.*
  INTO v_sale
  FROM public.sales AS s
  WHERE s.id = p_sale_id
    AND s.category = 'lanchonete'
    AND s.origin = 'autoatendimento'
  FOR UPDATE;

  IF NOT FOUND OR (NOT p_is_staff AND v_sale.user_id IS DISTINCT FROM p_actor_id) THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF (p_is_staff AND v_sale.status NOT IN ('pending', 'preparing', 'ready'))
     OR (NOT p_is_staff AND v_sale.status <> 'pending') THEN
    RAISE EXCEPTION 'INVALID_STATUS_TRANSITION'
      USING ERRCODE = 'P0001',
            DETAIL = jsonb_build_object('currentStatus', v_sale.status)::TEXT;
  END IF;

  IF v_sale.user_id IS NULL THEN
    RAISE EXCEPTION 'Account not found' USING ERRCODE = 'P0002';
  END IF;

  PERFORM 1
  FROM public.app_users AS account
  WHERE account.id = v_sale.user_id
  FOR UPDATE;

  PERFORM 1
  FROM public.products AS product
  WHERE product.id IN (
    SELECT item.product_id FROM public.sale_items AS item WHERE item.sale_id = v_sale.id
    UNION
    SELECT component.component_product_id
    FROM public.sale_items AS item
    JOIN public.sale_item_components AS component ON component.sale_item_id = item.id
    WHERE item.sale_id = v_sale.id
  )
  ORDER BY product.id
  FOR UPDATE;

  UPDATE public.products AS product
  SET stock = product.stock + returned.quantity
  FROM (
    SELECT consumed.product_id, SUM(consumed.quantity)::INTEGER AS quantity
    FROM (
      SELECT item.product_id, item.quantity
      FROM public.sale_items AS item
      JOIN public.products AS sold_product ON sold_product.id = item.product_id AND NOT sold_product.is_combo
      WHERE item.sale_id = v_sale.id
      UNION ALL
      SELECT component.component_product_id, item.quantity * component.quantity_per_combo
      FROM public.sale_items AS item
      JOIN public.sale_item_components AS component ON component.sale_item_id = item.id
      WHERE item.sale_id = v_sale.id
    ) AS consumed
    GROUP BY consumed.product_id
  ) AS returned
  WHERE product.id = returned.product_id
    AND product.stock IS NOT NULL;

  UPDATE public.sales AS s
  SET status = 'cancelled',
      status_updated_at = NOW(),
      status_updated_by = p_actor_id,
      cancellation_source = CASE WHEN p_is_staff THEN 'lanchonete' ELSE 'usuario' END
  WHERE s.id = v_sale.id;

  SELECT adjustment.new_balance
  INTO v_balance
  FROM public.adjust_account_balance(
    v_sale.user_id,
    v_sale.total,
    'credit',
    format('Estorno pedido Lanchonete #%s', v_sale.sale_number),
    p_actor_id::TEXT
  ) AS adjustment;

  RETURN QUERY SELECT v_sale.id, v_sale.sale_number, v_sale.total, v_balance;
END;
$$;
