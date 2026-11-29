-- Saldo zero não comprova pagamento. Apenas encerra solicitações sem valor a devolver.
ALTER TABLE public.refund_requests ADD COLUMN IF NOT EXISTS zero_balance_closed_at timestamptz;

CREATE OR REPLACE FUNCTION public.close_zero_balance_refunds()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  request_row public.refund_requests%ROWTYPE;
  current_balance numeric;
  closed_count integer := 0;
BEGIN
  FOR request_row IN
    SELECT r.* FROM public.refund_requests r
    WHERE r.status = 'pending' AND r.manual_claimed_by IS NULL
    FOR UPDATE SKIP LOCKED
  LOOP
    SELECT balance INTO current_balance FROM public.app_users
    WHERE id = request_row.user_id FOR UPDATE;
    IF current_balance = 0 AND NOT EXISTS (
      SELECT 1 FROM public.refund_payment_operations
      WHERE user_id = request_row.user_id AND status IN ('prepared', 'processing', 'unknown')
    ) THEN
      UPDATE public.refund_requests SET status = 'authorized', authorized_at = now(), zero_balance_closed_at = now()
      WHERE id = request_row.id;
      closed_count := closed_count + 1;
    END IF;
  END LOOP;
  RETURN closed_count;
END $$;

REVOKE ALL ON FUNCTION public.close_zero_balance_refunds() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.close_zero_balance_refunds() TO service_role;
