create or replace function increment_usage(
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
    generation_count = coalesce(generation_count, 0) + 1,
    generations_remaining = case
      when is_generation_deduction and coalesce(generations_remaining, 0) > 0
        then generations_remaining - 1
      else coalesce(generations_remaining, 0)
    end,
    updated_at = now()
  where id = row_user_id;
end;
$$;
