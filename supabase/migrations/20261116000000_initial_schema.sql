create table public.categories (
    id text primary key,
    title text not null,
    subtitle text not null,
    description text not null,
    price_from numeric(10, 2) not null check (price_from >= 0),
    quote_base_price numeric(10, 2) not null check (quote_base_price >= 0),
    servings text not null,
    lead_time text not null,
    image_url text not null,
    tag text not null,
    is_active boolean not null default true,
    created_at timestamptz not null default now()
);

create table public.products (
    id text primary key,
    name text not null,
    category_id text not null references public.categories(id) on delete restrict,
    description text not null,
    price_from numeric(10, 2) not null check (price_from >= 0),
    servings text not null,
    lead_time text not null,
    badge text,
    image_url text not null,
    ingredients_highlight text not null,
    is_active boolean not null default true,
    created_at timestamptz not null default now()
);

create table public.flavor_bases (
    id text primary key,
    name text not null,
    description text not null,
    tag text not null,
    color_hex text not null check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
    is_featured boolean not null default false,
    is_active boolean not null default true,
    created_at timestamptz not null default now()
);

create table public.flavor_fillings (
    id text primary key,
    name text not null,
    description text not null,
    tag text not null,
    is_active boolean not null default true,
    created_at timestamptz not null default now()
);

create table public.product_flavor_bases (
    product_id text not null references public.products(id) on delete cascade,
    flavor_base_id text not null references public.flavor_bases(id) on delete restrict,
    primary key (product_id, flavor_base_id)
);

create table public.availability (
    id uuid primary key default gen_random_uuid(),
    available_date date not null unique,
    capacity integer not null default 8 check (capacity > 0),
    reserved_count integer not null default 0 check (reserved_count >= 0 and reserved_count <= capacity),
    status text not null default 'unconfirmed'
        check (status in ('available', 'few', 'busy', 'unconfirmed')),
    updated_at timestamptz not null default now()
);

create table public.quote_requests (
    id uuid primary key default gen_random_uuid(),
    product_type text not null references public.categories(id) on delete restrict,
    product_id text references public.products(id) on delete restrict,
    occasion text not null,
    servings text not null,
    flavor_base text not null,
    flavor_base_id text references public.flavor_bases(id) on delete restrict,
    flavor_filling text not null,
    flavor_filling_id text references public.flavor_fillings(id) on delete restrict,
    style_theme text not null,
    color_palette text not null,
    event_date date not null,
    cake_message text,
    client_name text not null check (char_length(client_name) between 1 and 150),
    client_phone text check (client_phone is null or char_length(client_phone) <= 50),
    extra_notes text check (extra_notes is null or char_length(extra_notes) <= 2000),
    estimate_min numeric(10, 2) not null check (estimate_min >= 0),
    estimate_max numeric(10, 2) not null check (estimate_max >= estimate_min),
    status text not null default 'pending'
        check (status in ('pending', 'confirmed', 'cancelled')),
    created_at timestamptz not null default now()
);

create index products_category_id_idx on public.products(category_id);
create index product_flavor_bases_flavor_id_idx on public.product_flavor_bases(flavor_base_id);
create index quote_requests_status_created_at_idx on public.quote_requests(status, created_at desc);
create index quote_requests_event_date_idx on public.quote_requests(event_date);

create or replace function public.is_staff()
returns boolean
language sql
stable
set search_path = ''
as $$
    select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'staff', false);
$$;

revoke all on function public.is_staff() from public, anon;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_staff() to anon;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
    new.updated_at := now();
    return new;
end;
$$;

create trigger availability_set_updated_at
before update on public.availability
for each row execute function public.set_updated_at();

create or replace function public.refresh_availability_status()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
    if new.status = 'unconfirmed' then
        if new.reserved_count > 0 then
            raise exception 'Una fecha con pedidos confirmados no puede volver a A confirmar.';
        end if;
    else
        new.status := case
            when new.reserved_count >= new.capacity then 'busy'
            when new.capacity - new.reserved_count <= 3 then 'few'
            else 'available'
        end;
    end if;
    return new;
end;
$$;

create trigger availability_refresh_status
before insert or update of capacity, reserved_count, status on public.availability
for each row execute function public.refresh_availability_status();

create or replace function public.guard_availability_delete()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
    if exists (
        select 1
        from public.quote_requests
        where event_date = old.available_date
          and status = 'confirmed'
    ) then
        raise exception 'No se puede eliminar una fecha que tiene pedidos confirmados.';
    end if;
    return old;
end;
$$;

create trigger availability_guard_delete
before delete on public.availability
for each row execute function public.guard_availability_delete();

create or replace function public.manage_quote_capacity()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
    v_availability public.availability%rowtype;
    v_release_date date;
    v_reserve_date date;
begin
    if tg_op = 'DELETE' then
        if old.status = 'confirmed' then
            update public.availability
            set reserved_count = reserved_count - 1
            where available_date = old.event_date
              and reserved_count > 0;
            if not found then
                raise exception 'No se pudo restaurar el cupo de la fecha confirmada.';
            end if;
        end if;
        return old;
    end if;

    if tg_op = 'UPDATE' then
        if old.status = 'cancelled' and new.status <> 'cancelled' then
            raise exception 'Una solicitud cancelada no se puede reabrir; crea una nueva solicitud.';
        end if;
        if old.status = 'confirmed' and new.status = 'pending' then
            raise exception 'Un pedido confirmado debe cancelarse antes de liberar su cupo.';
        end if;

        if old.status = 'confirmed'
           and (new.status <> 'confirmed' or new.event_date <> old.event_date) then
            v_release_date := old.event_date;
        end if;
    end if;

    if tg_op = 'INSERT' then
        if new.status = 'confirmed' then
            v_reserve_date := new.event_date;
        end if;
    elsif new.status = 'confirmed'
       and (old.status <> 'confirmed' or new.event_date <> old.event_date) then
        v_reserve_date := new.event_date;
    end if;

    if v_release_date is not null then
        update public.availability
        set reserved_count = reserved_count - 1
        where available_date = v_release_date
          and reserved_count > 0;
        if not found then
            raise exception 'No se pudo restaurar el cupo de la fecha anterior.';
        end if;
    end if;

    if v_reserve_date is not null then
        select *
        into v_availability
        from public.availability
        where available_date = v_reserve_date
        for update;

        if not found then
            raise exception 'La fecha no está publicada por el taller.';
        end if;
        if v_availability.status = 'unconfirmed' then
            raise exception 'La fecha todavía requiere confirmación del taller.';
        end if;
        if v_availability.reserved_count >= v_availability.capacity then
            raise exception 'La fecha ya no tiene cupos disponibles.';
        end if;

        update public.availability
        set reserved_count = reserved_count + 1
        where id = v_availability.id;
    end if;

    return new;
end;
$$;

create trigger quote_requests_manage_capacity
before insert or update of status, event_date or delete on public.quote_requests
for each row execute function public.manage_quote_capacity();

create or replace function public.submit_quote(
    p_product_type text,
    p_product_id text,
    p_occasion text,
    p_servings text,
    p_flavor_base_id text,
    p_flavor_filling_id text,
    p_custom_filling text,
    p_style_theme text,
    p_color_palette text,
    p_event_date date,
    p_cake_message text,
    p_client_name text,
    p_client_phone text,
    p_extra_notes text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
    v_category public.categories%rowtype;
    v_product public.products%rowtype;
    v_base public.flavor_bases%rowtype;
    v_filling public.flavor_fillings%rowtype;
    v_availability public.availability%rowtype;
    v_filling_name text;
    v_multiplier numeric(5, 2) := 1;
    v_estimate_min numeric(10, 2);
    v_estimate_max numeric(10, 2);
    v_quote public.quote_requests%rowtype;
begin
    if nullif(btrim(p_product_type), '') is null
       or nullif(btrim(p_occasion), '') is null
       or nullif(btrim(p_servings), '') is null
       or nullif(btrim(p_style_theme), '') is null
       or nullif(btrim(p_color_palette), '') is null
       or nullif(btrim(p_client_name), '') is null
       or p_event_date is null then
        raise exception 'Completa los campos obligatorios de la cotización.';
    end if;
    if char_length(p_client_name) > 150
       or char_length(coalesce(p_client_phone, '')) > 50
       or char_length(coalesce(p_extra_notes, '')) > 2000
       or char_length(coalesce(p_cake_message, '')) > 200
       or char_length(p_product_type) > 80
       or char_length(p_occasion) > 100
       or char_length(p_servings) > 100
       or char_length(p_style_theme) > 120
       or char_length(p_color_palette) > 120 then
        raise exception 'Uno o más campos superan la longitud permitida.';
    end if;
    if p_event_date < current_date then
        raise exception 'No se aceptan solicitudes para fechas pasadas.';
    end if;

    select *
    into v_category
    from public.categories
    where id = p_product_type
      and is_active;
    if not found then
        raise exception 'La categoría seleccionada no está disponible.';
    end if;

    if p_product_id is not null then
        select *
        into v_product
        from public.products
        where id = p_product_id
          and category_id = p_product_type
          and is_active;
        if not found then
            raise exception 'El producto seleccionado no pertenece a la categoría activa.';
        end if;
    end if;

    select *
    into v_base
    from public.flavor_bases
    where id = p_flavor_base_id
      and is_active;
    if not found then
        raise exception 'El sabor de bizcocho seleccionado no está disponible.';
    end if;

    if p_product_id is not null and not exists (
        select 1
        from public.product_flavor_bases
        where product_id = p_product_id
          and flavor_base_id = p_flavor_base_id
    ) then
        raise exception 'El sabor de bizcocho no está disponible para ese producto.';
    end if;

    if p_flavor_filling_id is not null then
        select *
        into v_filling
        from public.flavor_fillings
        where id = p_flavor_filling_id
          and is_active;
        if not found then
            raise exception 'El relleno seleccionado no está disponible.';
        end if;
        v_filling_name := v_filling.name;
    else
        v_filling_name := nullif(btrim(p_custom_filling), '');
        if v_filling_name is null or char_length(v_filling_name) > 200 then
            raise exception 'Selecciona un relleno válido.';
        end if;
    end if;

    select *
    into v_availability
    from public.availability
    where available_date = p_event_date;
    if found and v_availability.status = 'busy' then
        raise exception 'La fecha ya no tiene cupos; elige otra fecha.';
    end if;

    if p_servings ilike '%25 a 35%' then
        v_multiplier := 1.4;
    elsif p_servings ilike '%40+%' then
        v_multiplier := 1.9;
    elsif p_servings ilike '%6 a 10%' then
        v_multiplier := 0.85;
    elsif p_servings ilike '%1 a 3%' then
        v_multiplier := 0.5;
    end if;
    v_estimate_min := round(v_category.quote_base_price * v_multiplier);
    v_estimate_max := round(v_estimate_min * 1.25);

    insert into public.quote_requests (
        product_type,
        product_id,
        occasion,
        servings,
        flavor_base,
        flavor_base_id,
        flavor_filling,
        flavor_filling_id,
        style_theme,
        color_palette,
        event_date,
        cake_message,
        client_name,
        client_phone,
        extra_notes,
        estimate_min,
        estimate_max,
        status
    )
    values (
        p_product_type,
        p_product_id,
        btrim(p_occasion),
        btrim(p_servings),
        v_base.name,
        v_base.id,
        v_filling_name,
        p_flavor_filling_id,
        btrim(p_style_theme),
        btrim(p_color_palette),
        p_event_date,
        nullif(btrim(p_cake_message), ''),
        btrim(p_client_name),
        nullif(btrim(p_client_phone), ''),
        nullif(btrim(p_extra_notes), ''),
        v_estimate_min,
        v_estimate_max,
        'pending'
    )
    returning * into v_quote;

    return jsonb_build_object(
        'id', v_quote.id,
        'status', v_quote.status,
        'estimate_min', v_quote.estimate_min,
        'estimate_max', v_quote.estimate_max,
        'created_at', v_quote.created_at
    );
end;
$$;

create or replace function public.admin_save_product(
    p_product jsonb,
    p_flavor_base_ids text[]
)
returns public.products
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
    v_product public.products%rowtype;
    v_product_id text;
begin
    if not public.is_staff() then
        raise exception 'Solo el personal autorizado puede editar productos.';
    end if;

    v_product_id := nullif(btrim(p_product ->> 'id'), '');
    if v_product_id is null then
        raise exception 'El identificador del producto es obligatorio.';
    end if;
    if exists (
        select 1
        from unnest(coalesce(p_flavor_base_ids, array[]::text[])) as selected(id)
        left join public.flavor_bases as base on base.id = selected.id
        where base.id is null or not base.is_active
    ) then
        raise exception 'Todos los sabores asignados deben estar activos.';
    end if;

    insert into public.products (
        id, name, category_id, description, price_from, servings,
        lead_time, badge, image_url, ingredients_highlight, is_active
    )
    values (
        v_product_id,
        btrim(p_product ->> 'name'),
        p_product ->> 'category_id',
        btrim(p_product ->> 'description'),
        (p_product ->> 'price_from')::numeric,
        btrim(p_product ->> 'servings'),
        btrim(p_product ->> 'lead_time'),
        nullif(btrim(p_product ->> 'badge'), ''),
        btrim(p_product ->> 'image_url'),
        btrim(p_product ->> 'ingredients_highlight'),
        coalesce((p_product ->> 'is_active')::boolean, true)
    )
    on conflict (id) do update set
        name = excluded.name,
        category_id = excluded.category_id,
        description = excluded.description,
        price_from = excluded.price_from,
        servings = excluded.servings,
        lead_time = excluded.lead_time,
        badge = excluded.badge,
        image_url = excluded.image_url,
        ingredients_highlight = excluded.ingredients_highlight,
        is_active = excluded.is_active
    returning * into v_product;

    delete from public.product_flavor_bases
    where product_id = v_product.id;

    insert into public.product_flavor_bases (product_id, flavor_base_id)
    select v_product.id, selected.id
    from unnest(coalesce(p_flavor_base_ids, array[]::text[])) as selected(id)
    on conflict do nothing;

    return v_product;
end;
$$;

revoke all on function public.submit_quote(text, text, text, text, text, text, text, text, text, date, text, text, text, text) from public;
grant execute on function public.submit_quote(text, text, text, text, text, text, text, text, text, date, text, text, text, text) to service_role;
revoke all on function public.admin_save_product(jsonb, text[]) from public, anon;
grant execute on function public.admin_save_product(jsonb, text[]) to authenticated;
revoke all on function public.manage_quote_capacity() from public, anon, authenticated;

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.flavor_bases enable row level security;
alter table public.flavor_fillings enable row level security;
alter table public.product_flavor_bases enable row level security;
alter table public.availability enable row level security;
alter table public.quote_requests enable row level security;

create policy "Public can read active categories"
on public.categories for select to anon, authenticated
using (is_active or public.is_staff());
create policy "Staff can manage categories"
on public.categories for all to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy "Public can read active products"
on public.products for select to anon, authenticated
using (
    is_active
    and exists (
        select 1 from public.categories
        where id = category_id and is_active
    )
    or public.is_staff()
);
create policy "Staff can manage products"
on public.products for all to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy "Public can read active base flavors"
on public.flavor_bases for select to anon, authenticated
using (is_active or public.is_staff());
create policy "Staff can manage base flavors"
on public.flavor_bases for all to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy "Public can read active filling flavors"
on public.flavor_fillings for select to anon, authenticated
using (is_active or public.is_staff());
create policy "Staff can manage filling flavors"
on public.flavor_fillings for all to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy "Public can read active product flavor options"
on public.product_flavor_bases for select to anon, authenticated
using (
    exists (
        select 1
        from public.products as product
        join public.categories as category on category.id = product.category_id
        join public.flavor_bases as base on base.id = flavor_base_id
        where product.id = product_id
          and product.is_active
          and category.is_active
          and base.is_active
    )
    or public.is_staff()
);
create policy "Staff can manage product flavor options"
on public.product_flavor_bases for all to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy "Public can read current and future availability"
on public.availability for select to anon, authenticated
using (available_date >= current_date or public.is_staff());
create policy "Staff can manage availability"
on public.availability for all to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy "Staff can read quote requests"
on public.quote_requests for select to authenticated
using (public.is_staff());
create policy "Staff can update quote requests"
on public.quote_requests for update to authenticated
using (public.is_staff())
with check (public.is_staff());
create policy "Staff can delete quote requests"
on public.quote_requests for delete to authenticated
using (public.is_staff());

revoke all on table public.categories, public.products, public.flavor_bases,
    public.flavor_fillings, public.product_flavor_bases, public.availability,
    public.quote_requests from public, anon, authenticated;

grant select on public.categories, public.products, public.flavor_bases,
    public.flavor_fillings, public.product_flavor_bases, public.availability
    to anon, authenticated;
grant select, insert, update, delete on public.categories,
    public.flavor_bases, public.flavor_fillings to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, update, delete on public.quote_requests to authenticated;
grant insert (available_date, capacity, status) on public.availability to authenticated;
grant update (capacity, status) on public.availability to authenticated;
grant delete on public.availability to authenticated;
