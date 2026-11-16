-- Academic-only sample records for the original Dulce Idea project.
-- Inserts only when the quote fixture set is absent; a complete rerun is a no-op.
-- Never update or delete existing application records.

begin;

select pg_advisory_xact_lock(hashtext('dulce-idea-academic-fixtures-v1'));

do $$
declare
    v_quote_count integer;
    v_availability_count integer;
begin
    select count(*)
    into v_quote_count
    from public.quote_requests
    where id between
        'd0000000-0000-4000-8000-000000000001'::uuid
        and 'd0000000-0000-4000-8000-000000000018'::uuid;

    select count(*)
    into v_availability_count
    from public.availability
    where available_date in (
        date '2026-12-07',
        date '2026-12-14',
        date '2026-12-21',
        date '2026-12-28'
    );

    if exists (
        select 1
        from public.quote_requests
        where id between
            'd0000000-0000-4000-8000-000000000001'::uuid
            and 'd0000000-0000-4000-8000-000000000018'::uuid
          and (
              client_name not like 'ACADEMIC DEMO - %'
              or coalesce(extra_notes, '') not like 'ACADEMIC DEMO ONLY - %'
          )
    ) then
        raise exception 'Academic fixture ID collision; no records were changed.';
    end if;

    if exists (
        select 1
        from public.quote_requests
        where client_name like 'ACADEMIC DEMO - %'
          and id not between
              'd0000000-0000-4000-8000-000000000001'::uuid
              and 'd0000000-0000-4000-8000-000000000018'::uuid
    ) then
        raise exception 'Academic fixture marker already exists with unexpected IDs.';
    end if;

    if v_quote_count = 18 and v_availability_count = 4 then
        raise notice 'Academic fixtures already exist; no changes made.';
        return;
    end if;

    if v_quote_count <> 0 then
        raise exception 'Partial academic quote fixture set detected; no records were changed.';
    end if;

    if v_availability_count = 0 then
        insert into public.availability (available_date, capacity, status)
        values
            (date '2026-12-07', 8, 'available'),
            (date '2026-12-14', 8, 'available'),
            (date '2026-12-21', 8, 'available'),
            (date '2026-12-28', 8, 'unconfirmed');
    elsif v_availability_count = 4 then
        if exists (
            select 1
            from public.availability
            where (available_date = date '2026-12-07' and (capacity <> 8 or reserved_count <> 0 or status <> 'available'))
               or (available_date = date '2026-12-14' and (capacity <> 8 or reserved_count <> 0 or status <> 'available'))
               or (available_date = date '2026-12-21' and (capacity <> 8 or reserved_count <> 0 or status <> 'available'))
               or (available_date = date '2026-12-28' and (capacity <> 8 or reserved_count <> 0 or status <> 'unconfirmed'))
        ) then
            raise exception 'Academic availability rows differ from the expected empty fixture dates; no records were changed.';
        end if;
    else
        raise exception 'Partial academic availability fixture set detected; no records were changed.';
    end if;

    insert into public.quote_requests (
        id,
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
    values
        ('d0000000-0000-4000-8000-000000000001', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-07', null, 'ACADEMIC DEMO - Pendiente 01', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'pending'),
        ('d0000000-0000-4000-8000-000000000002', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-07', null, 'ACADEMIC DEMO - Confirmada 01', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000003', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-14', null, 'ACADEMIC DEMO - Confirmada 02', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000004', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-14', null, 'ACADEMIC DEMO - Confirmada 03', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000005', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-14', null, 'ACADEMIC DEMO - Confirmada 04', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000006', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-14', null, 'ACADEMIC DEMO - Confirmada 05', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000007', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-14', null, 'ACADEMIC DEMO - Confirmada 06', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000008', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-14', null, 'ACADEMIC DEMO - Cancelada 01', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'cancelled'),
        ('d0000000-0000-4000-8000-000000000009', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-21', null, 'ACADEMIC DEMO - Confirmada 07', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000010', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-21', null, 'ACADEMIC DEMO - Confirmada 08', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000011', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-21', null, 'ACADEMIC DEMO - Confirmada 09', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000012', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-21', null, 'ACADEMIC DEMO - Confirmada 10', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000013', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-21', null, 'ACADEMIC DEMO - Confirmada 11', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000014', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-21', null, 'ACADEMIC DEMO - Confirmada 12', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000015', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-21', null, 'ACADEMIC DEMO - Confirmada 13', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000016', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-21', null, 'ACADEMIC DEMO - Confirmada 14', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'confirmed'),
        ('d0000000-0000-4000-8000-000000000017', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-07', null, 'ACADEMIC DEMO - Pendiente 02', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'pending'),
        ('d0000000-0000-4000-8000-000000000018', 'tortas', 'torta-vintage-frambuesa', 'Demostracion academica', '15 a 20 porciones', 'Vainilla Francesa Clásica', 'vainilla', 'Frambuesa Confitada Natural', 'frambuesa', 'ACADEMIC DEMO - Torta de muestra', 'Rosa y crema', date '2026-12-07', null, 'ACADEMIC DEMO - Pendiente 03', null, 'ACADEMIC DEMO ONLY - Fictitious academic record. No customer data.', 180.00, 225.00, 'pending');
end;
$$;

commit;
