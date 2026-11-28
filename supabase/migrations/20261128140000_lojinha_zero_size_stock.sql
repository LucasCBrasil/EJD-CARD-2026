-- A reserva da última unidade zera todos os tamanhos. A regra anterior exigia total
-- maior que zero e o banco recusava a venda.
CREATE OR REPLACE FUNCTION public.valid_lojinha_size_stock(p_size_stock JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  v_entry RECORD;
  v_quantity NUMERIC;
  v_total NUMERIC := 0;
BEGIN
  IF p_size_stock IS NULL THEN
    RETURN TRUE;
  END IF;
  IF jsonb_typeof(p_size_stock) <> 'object' OR p_size_stock = '{}'::JSONB THEN
    RETURN FALSE;
  END IF;

  FOR v_entry IN SELECT * FROM jsonb_each(p_size_stock)
  LOOP
    IF v_entry.key NOT IN (
      'PP', 'PP Baby Look', 'P', 'P Baby Look', 'M', 'M Baby Look',
      'G', 'G Baby Look', 'GG', 'GG Baby Look'
    )
       OR jsonb_typeof(v_entry.value) <> 'number'
       OR v_entry.value::TEXT !~ '^(0|[1-9][0-9]*)$'
       OR LENGTH(v_entry.value::TEXT) > 10 THEN
      RETURN FALSE;
    END IF;

    v_quantity := v_entry.value::TEXT::NUMERIC;
    IF v_quantity > 2147483647 THEN
      RETURN FALSE;
    END IF;
    v_total := v_total + v_quantity;
    IF v_total > 2147483647 THEN
      RETURN FALSE;
    END IF;
  END LOOP;

  RETURN TRUE;
END;
$$;
