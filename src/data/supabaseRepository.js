import { isSupabaseConfigured, supabase } from '../supabase';

const requireClient = () => {
    if (!isSupabaseConfigured || !supabase) {
        throw new Error('Supabase no está configurado. Revisa VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY.');
    }
    return supabase;
};

const unwrap = (result, operation) => {
    if (result.error) {
        throw new Error(`${operation}: ${result.error.message}`);
    }
    return result.data;
};

const todayIso = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const mapCategory = (category) => ({
    id: category.id,
    title: category.title,
    subtitle: category.subtitle,
    description: category.description,
    priceFrom: Number(category.price_from),
    quoteBasePrice: Number(category.quote_base_price),
    servings: category.servings,
    leadTime: category.lead_time,
    image: category.image_url,
    tag: category.tag,
    isActive: category.is_active
});

const mapBase = (base) => ({
    id: base.id,
    name: base.name,
    description: base.description,
    tag: base.tag,
    colorHex: base.color_hex,
    isFeatured: base.is_featured,
    isActive: base.is_active
});

const mapFilling = (filling) => ({
    id: filling.id,
    name: filling.name,
    description: filling.description,
    tag: filling.tag,
    isActive: filling.is_active
});

const mapAvailability = (item) => ({
    id: item.id,
    availableDate: item.available_date,
    capacity: item.capacity,
    reservedCount: item.reserved_count,
    status: item.status,
    updatedAt: item.updated_at
});

const mapProduct = (product, baseMap, relations) => ({
    id: product.id,
    name: product.name,
    category: product.category_id,
    description: product.description,
    priceFrom: Number(product.price_from),
    servings: product.servings,
    leadTime: product.lead_time,
    badge: product.badge ?? '',
    image: product.image_url,
    ingredientsHighlight: product.ingredients_highlight,
    isActive: product.is_active,
    flavorsAvailable: relations
        .filter((relation) => relation.product_id === product.id)
        .map((relation) => baseMap.get(relation.flavor_base_id))
        .filter(Boolean)
});

const categoryToRow = (category) => ({
    id: category.id.trim(),
    title: category.title.trim(),
    subtitle: category.subtitle.trim(),
    description: category.description.trim(),
    price_from: Number(category.priceFrom),
    quote_base_price: Number(category.quoteBasePrice),
    servings: category.servings.trim(),
    lead_time: category.leadTime.trim(),
    image_url: category.image.trim(),
    tag: category.tag.trim(),
    is_active: Boolean(category.isActive)
});

const flavorToRow = (flavor, type) => ({
    id: flavor.id.trim(),
    name: flavor.name.trim(),
    description: flavor.description.trim(),
    tag: flavor.tag.trim(),
    is_active: Boolean(flavor.isActive),
    ...(type === 'base'
        ? { color_hex: flavor.colorHex.trim(), is_featured: Boolean(flavor.isFeatured) }
        : {})
});

const productToRow = (product) => ({
    id: product.id.trim(),
    name: product.name.trim(),
    category_id: product.category.trim(),
    description: product.description.trim(),
    price_from: Number(product.priceFrom),
    servings: product.servings.trim(),
    lead_time: product.leadTime.trim(),
    badge: product.badge.trim() || null,
    image_url: product.image.trim(),
    ingredients_highlight: product.ingredientsHighlight.trim(),
    is_active: Boolean(product.isActive)
});

export async function getPublicData() {
    const client = requireClient();
    const [categoriesResult, productsResult, basesResult, fillingsResult, relationsResult, availabilityResult] = await Promise.all([
        client.from('categories').select('*').eq('is_active', true).order('id'),
        client.from('products').select('*').eq('is_active', true).order('name'),
        client.from('flavor_bases').select('*').eq('is_active', true).order('name'),
        client.from('flavor_fillings').select('*').eq('is_active', true).order('name'),
        client.from('product_flavor_bases').select('product_id, flavor_base_id'),
        client.from('availability').select('*').gte('available_date', todayIso()).order('available_date')
    ]);

    const categories = unwrap(categoriesResult, 'No se pudieron cargar las categorías').map(mapCategory);
    const products = unwrap(productsResult, 'No se pudieron cargar los productos');
    const bases = unwrap(basesResult, 'No se pudieron cargar los sabores de bizcocho').map(mapBase);
    const fillings = unwrap(fillingsResult, 'No se pudieron cargar los rellenos').map(mapFilling);
    const relations = unwrap(relationsResult, 'No se pudieron cargar los sabores por producto');
    const baseMap = new Map(bases.map((base) => [base.id, base]));

    return {
        categories,
        products: products.map((product) => mapProduct(product, baseMap, relations)),
        flavorBases: bases,
        featuredBases: bases.filter((base) => base.isFeatured),
        flavorFillings: fillings,
        availability: unwrap(availabilityResult, 'No se pudo cargar la disponibilidad').map(mapAvailability)
    };
}

export async function submitQuote(quote, captchaToken) {
    const result = await requireClient().functions.invoke('submit-quote', {
        body: { quote, captchaToken }
    });
    if (result.error) {
        let responseError = '';
        if (result.error.context instanceof Response) {
            try {
                const responseBody = await result.error.context.clone().json();
                if (typeof responseBody?.error === 'string') responseError = responseBody.error;
            } catch {
                responseError = '';
            }
        }
        throw new Error(`No se pudo registrar la solicitud: ${responseError || result.error.message}`);
    }
    const data = result.data;
    if (!data?.id || data.status !== 'pending') {
        throw new Error('Supabase no confirmó el registro de la solicitud.');
    }
    return {
        id: data.id,
        status: data.status,
        estimateMin: Number(data.estimate_min),
        estimateMax: Number(data.estimate_max)
    };
}

export async function getAdminData() {
    const client = requireClient();
    const [categoriesResult, productsResult, basesResult, fillingsResult, relationsResult, availabilityResult, quotesResult] = await Promise.all([
        client.from('categories').select('*').order('id'),
        client.from('products').select('*').order('name'),
        client.from('flavor_bases').select('*').order('name'),
        client.from('flavor_fillings').select('*').order('name'),
        client.from('product_flavor_bases').select('product_id, flavor_base_id'),
        client.from('availability').select('*').order('available_date'),
        client.from('quote_requests').select('*').order('created_at', { ascending: false })
    ]);
    const categories = unwrap(categoriesResult, 'No se pudieron cargar las categorías').map(mapCategory);
    const products = unwrap(productsResult, 'No se pudieron cargar los productos');
    const bases = unwrap(basesResult, 'No se pudieron cargar los sabores de bizcocho').map(mapBase);
    const fillings = unwrap(fillingsResult, 'No se pudieron cargar los rellenos').map(mapFilling);
    const relations = unwrap(relationsResult, 'No se pudieron cargar las relaciones de sabores');
    const baseMap = new Map(bases.map((base) => [base.id, base]));

    return {
        categories,
        products: products.map((product) => mapProduct(product, baseMap, relations)),
        flavorBases: bases,
        flavorFillings: fillings,
        availability: unwrap(availabilityResult, 'No se pudo cargar la disponibilidad').map(mapAvailability),
        quoteRequests: unwrap(quotesResult, 'No se pudieron cargar las solicitudes')
    };
}

export async function saveCategory(category) {
    const result = await requireClient()
        .from('categories')
        .upsert(categoryToRow(category))
        .select('id')
        .single();
    return unwrap(result, 'No se pudo guardar la categoría');
}

export async function saveFlavor(flavor, type) {
    const table = type === 'base' ? 'flavor_bases' : 'flavor_fillings';
    const result = await requireClient()
        .from(table)
        .upsert(flavorToRow(flavor, type))
        .select('id')
        .single();
    return unwrap(result, 'No se pudo guardar el sabor');
}

export async function saveProduct(product) {
    const result = await requireClient().rpc('admin_save_product', {
        p_product: productToRow(product),
        p_flavor_base_ids: product.flavorBaseIds
    });
    return unwrap(result, 'No se pudo guardar el producto y sus sabores');
}

export async function saveAvailability(availability) {
    const result = await requireClient()
        .from('availability')
        .upsert({
            available_date: availability.availableDate,
            capacity: Number(availability.capacity),
            status: availability.status
        }, { onConflict: 'available_date' })
        .select('id')
        .single();
    return unwrap(result, 'No se pudo guardar la fecha de disponibilidad');
}

export async function setAvailabilityActive(id, availableDate) {
    const result = await requireClient()
        .from('availability')
        .delete()
        .eq('id', id)
        .eq('available_date', availableDate)
        .select('id')
        .single();
    return unwrap(result, 'No se pudo eliminar la fecha; revisa si tiene pedidos confirmados');
}

export async function updateQuoteRequest(id, changes) {
    const result = await requireClient()
        .from('quote_requests')
        .update(changes)
        .eq('id', id)
        .select('id, status')
        .single();
    return unwrap(result, 'No se pudo actualizar la solicitud');
}

export async function deleteQuoteRequest(id) {
    const result = await requireClient()
        .from('quote_requests')
        .delete()
        .eq('id', id)
        .select('id')
        .single();
    return unwrap(result, 'No se pudo eliminar la solicitud');
}

export async function setCatalogItemActive(table, id, isActive) {
    const allowedTables = new Set(['categories', 'products', 'flavor_bases', 'flavor_fillings']);
    if (!allowedTables.has(table)) {
        throw new Error('Tipo de catálogo no reconocido.');
    }
    const result = await requireClient()
        .from(table)
        .update({ is_active: isActive })
        .eq('id', id)
        .select('id')
        .single();
    return unwrap(result, 'No se pudo actualizar el estado del elemento');
}
