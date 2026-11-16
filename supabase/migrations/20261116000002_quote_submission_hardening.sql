create or replace function public.validate_quote_servings()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
    if new.servings not in (
        '1 a 3 porciones (Bento)',
        '6 a 10 porciones',
        '15 a 20 porciones',
        '25 a 35 porciones',
        '40+ personas (2 Pisos)'
    ) then
        raise exception 'La opción de porciones no es válida.';
    end if;
    return new;
end;
$$;

create trigger quote_requests_validate_servings
before insert on public.quote_requests
for each row execute function public.validate_quote_servings();

revoke all on function public.submit_quote(text, text, text, text, text, text, text, text, text, date, text, text, text, text)
    from public, anon, authenticated;
grant execute on function public.submit_quote(text, text, text, text, text, text, text, text, text, date, text, text, text, text)
    to service_role;
revoke all on function public.validate_quote_servings() from public, anon, authenticated;
