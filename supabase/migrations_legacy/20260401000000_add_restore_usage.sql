-- Add restore_usage RPC to fallback fail-closed generations

create or replace function restore_usage(
  row_user_id uuid,
  is_generation_deduction boolean
)
returns void
language plpgsql
security definer
as $$
begin
  update public.profiles
  set
    generation_count = GREATEST(coalesce(generation_count, 0) - 1, 0),
    generations_remaining = case
      when is_generation_deduction
        then coalesce(generations_remaining, 0) + 1
      else coalesce(generations_remaining, 0)
    end,
    updated_at = now()
  where id = row_user_id;
end;
$$;
