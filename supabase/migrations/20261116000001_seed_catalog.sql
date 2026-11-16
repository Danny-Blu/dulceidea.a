insert into public.categories (
    id, title, subtitle, description, price_from, quote_base_price,
    servings, lead_time, image_url, tag
) values
    ('tortas', 'Tortas Personalizadas', 'Diseños únicos en buttercream', 'Tortas de autor decoradas a la medida para cumpleaños, bodas, aniversarios y momentos inolvidables.', 180, 180, '12 a 45 porciones', 'Mínimo 5 a 7 días', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80', 'Estrella de la casa'),
    ('minicakes', 'Mini Cakes & Bento', 'El detalle tierno y perfecto', 'Pastelitos individuales de 10 a 12 cm de diámetro en packaging ecológico con velita y dedicatoria.', 65, 70, '1 a 3 porciones', 'Mínimo 3 días', 'https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=800&q=80', 'Tendencia viral'),
    ('cupcakes', 'Cupcakes de Autor', 'Bocados esponjosos y delicados', 'Packs de 6 o 12 unidades con rosetones de buttercream suizo, chispas artesanales y rellenos sorpresa.', 75, 90, 'Pack 6 / 12 unid.', 'Mínimo 3 días', 'https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?auto=format&fit=crop&w=800&q=80', 'Ideal para compartir'),
    ('cookies', 'Cookies Decoradas', 'Galletas de mantequilla y glaseado', 'Masa sableé de vainilla con glaseado real detallado a mano. Diseños temáticos que enamoran a primera vista.', 85, 95, 'Docena decorada', 'Mínimo 5 días', 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=800&q=80', 'Detalle para recuerdo'),
    ('boxes', 'Boxes Dulces & Regalos', 'La combinación más dulce', 'Cajas de regalo con mini cake, macarons, trufas de chocolate y flores secas. Listas para sorprender.', 140, 160, 'Box degustación', 'Mínimo 4 días', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80', 'Favorito para regalar'),
    ('postres', 'Postres Individuales', 'Vasitos & tartas boutique', 'Tartaletas de frutos rojos, shots de maracuyá, pavlovas y cheesecakes para mesas dulces de fiesta.', 90, 85, 'Docena surtida', 'Mínimo 4 días', 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=800&q=80', 'Para tu mesa dulce')
on conflict (id) do nothing;

insert into public.flavor_bases (id, name, description, tag, color_hex, is_featured) values
    ('chocolate', 'Chocolate Belga Húmedo', 'Bizcocho profundo con cacao 70%, increíblemente tierno y húmedo gracias al toque de café.', 'Intenso & Sedoso', '#432818', true),
    ('vainilla', 'Vainilla Francesa Clásica', 'Aromático bizcocho con semillas naturales de vainilla de Madagascar y miga esponjosa.', 'El Clásico Amado', '#F5C49D', true),
    ('redvelvet', 'Red Velvet Terciopelo', 'Bizcocho carmesí suave con una pizca de cacao y textura sedosa que se derrite en boca.', 'Elegante & Icónico', '#C44E72', true),
    ('limon', 'Limón & Semillas de Amapola', 'Fresco y cítrico, infusionado con ralladura de limones sutiles y crujientes semillas de amapola.', 'Refrescante', '#EED971', true),
    ('naranja', 'Naranja Glaseada Especiada', 'Masa perfumada con jugo de naranja natural, canela suave y cardamomo ligero.', 'Cálido & Aromático', '#E28B52', true),
    ('marmoleado', 'Marmoleado Vainilla & Choco', 'La armonía perfecta entre el cacao oscuro y la vainilla dorada en espirales artesanales.', 'Favorito de Todos', '#8A645A', true),
    ('canela-nuez-moscada', 'Canela y nuez moscada', 'Sabor disponible para este producto del catálogo.', 'Disponible en producto', '#8A645A', false),
    ('mix-del-chef', 'Mix del chef', 'Sabor disponible para este producto del catálogo.', 'Disponible en producto', '#8A645A', false),
    ('chocolate-lover', 'Chocolate lover', 'Sabor disponible para este producto del catálogo.', 'Disponible en producto', '#8A645A', false),
    ('frutal-vainilla', 'Frutal vainilla', 'Sabor disponible para este producto del catálogo.', 'Disponible en producto', '#8A645A', false),
    ('frutos-rojos', 'Frutos rojos', 'Sabor disponible para este producto del catálogo.', 'Disponible en producto', '#8A645A', false),
    ('lemon-pie-merengue-suizo', 'Lemon pie con merengue suizo', 'Sabor disponible para este producto del catálogo.', 'Disponible en producto', '#8A645A', false)
on conflict (id) do nothing;

insert into public.flavor_fillings (id, name, description, tag) values
    ('frambuesa', 'Frambuesa Confitada Natural', 'Coulis artesanal elaborado en nuestro taller con frambuesas enteras sin conservantes.', 'Toque Ácido Perfecto'),
    ('dulcedeleche', 'Dulce de Leche Artesanal', 'Elaboración lenta al estilo tradicional, denso, cremoso y con un brillo irresistible.', 'Tradición Pura'),
    ('ganache', 'Ganache de Chocolate Amargo', 'Emulsión untuosa de chocolate 60% cacao y crema de leche fresca.', 'Chocoholic'),
    ('creamcheese', 'Cream Cheese Suave & Sedoso', 'Crema batida de queso philadelphia con notas de limón y vainilla pura.', 'Equilibrado & Ligero'),
    ('oreo', 'Crema Cookies & Cream Oreo', 'Base de buttercream suave con tropezones crujientes de galleta oreo original.', 'El Favorito Juvenil'),
    ('frutilla', 'Fresas Frescas Maceradas', 'Fresas frescas troceadas y maceradas en jugo de naranja con crema pastelera sedosa.', 'Fresco & Frutal'),
    ('manjar', 'Cajeta / Dulce de Leche Casero', 'Receta de la abuela, con leche de rancho y un punto exacto de caramelo suave.', 'Suave & Dulce')
on conflict (id) do nothing;

insert into public.products (
    id, name, category_id, description, price_from, servings, lead_time,
    badge, image_url, ingredients_highlight
) values
    ('torta-vintage-frambuesa', 'Torta Vintage Lambeth Frambuesa', 'tortas', 'Estilo clásico victoriano con delicados olanes en buttercream de vainilla y corazón de coulis de frambuesa fresca.', 220, '15 a 18 porciones', '5 días', 'MÁS PEDIDO', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80', 'Mantequilla pura de rancho, frambuesas frescas y extracto natural de vainilla.'),
    ('bento-cake-cherries', 'Bento Cake "Sweet Cherries"', 'minicakes', 'Mini torta estilo coreano con ilustración artesanal de cerezas en relieve y frase personalizada a mano.', 70, '2 a 3 porciones (10 cm)', '3 días', 'MÁS PEDIDO', 'https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=800&q=80', 'Bizcocho húmedo, buttercream suave no empalagoso y dedicatoria con manga pastelera.'),
    ('torta-floral-botanica', 'Torta Botánica Silvestre & Higos', 'tortas', 'Semi naked cake con flores orgánicas prensadas, higos frescos, romero y toques de pan de oro comestible.', 260, '20 a 24 porciones', '6 días', 'EDICIÓN ESPECIAL', 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=800&q=80', 'Flores comestibles de huerto orgánico, frutas de estación y ganache blanco ligero.'),
    ('cupcakes-rosas-champagne', 'Caja Bouquet de Cupcakes Floral', 'cupcakes', 'Pack de 12 cupcakes decorados como un ramo de rosas y peonías en buttercream con matices de rosa empolvado.', 110, '12 unidades', '3 días', 'PERSONALIZABLE', 'https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?auto=format&fit=crop&w=800&q=80', 'Cacao holandés, queso crema philadelphia y colorantes naturales.'),
    ('cookies-sablee-acuarela', 'Cookies Acuarela & Letras Doradas', 'cookies', 'Galletas de mantequilla con técnica de pintura en acuarela comestible y nombres caligrafiados en oro 24k comestible.', 95, '12 galletas individuales', '5 días', 'NUEVO', 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=800&q=80', 'Mantequilla pura sin sal, glaseado royal elástico y polvos perlados aprobados.'),
    ('box-celebracion-deluxe', 'Box "Celebración Dulce Momento"', 'boxes', 'Hermosa caja kraft con visor: contiene 1 mini cake personalizado + 4 macarons franceses + 2 cake pops + velita mágica.', 165, 'Ideal para 2 personas', '4 días', 'MÁS PEDIDO', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80', 'Presentación con cinta de raso frambuesa, tarjeta caligrafiada y cerillos artesanales.'),
    ('torta-chocolate-ganache-supreme', 'Torta Cacao Supreme & Avellanas', 'tortas', 'Capas intensas de bizcochuelo de chocolate 70%, relleno de ganache batido y praliné crujiente de avellanas.', 240, '18 a 22 porciones', '5 días', 'MÁS PEDIDO', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80', 'Chocolate belga semiamargo, crema de leche fresca y avellanas tostadas a mano.'),
    ('tartaletas-frutos-rojos', 'Dúo Tartaletas Frutos del Valle', 'postres', 'Base crocante de masa brisée rellena de crema pastelera infusionada en vainas de vainilla y corona de frutillas y moras.', 85, 'Caja x 4 tartaletas', '3 días', 'NUEVO', 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=800&q=80', 'Fresas frescas de temporada, crema pastelera cocida a fuego lento.'),
    ('torta-minimalista-bento-pasteles', 'Bento Cake Minimalista "Love Notes"', 'minicakes', 'Fondo rosa chantilly empolvado con corazones rojos miniatura y texto personalizable en tipografía script delicada.', 75, '2 a 3 porciones', '3 días', 'PERSONALIZABLE', 'https://images.unsplash.com/photo-1621303837174-89787a7d4729?auto=format&fit=crop&w=800&q=80', 'Packaging térmico bagazo de caña biodegradable con tenedor de madera.'),
    ('torta-infantil-osito-vintage', 'Torta Temática "Little Bear & Stars"', 'tortas', 'Diseño tierno modelado para primer añito o baby shower con osito en azúcar, nubes esponjosas y estrellitas doradas.', 290, '25 a 30 porciones', '7 días', 'EDICIÓN ESPECIAL', 'https://images.unsplash.com/photo-1542826438-bd32f43d626f?auto=format&fit=crop&w=800&q=80', 'Modelado 100% comestible sin alambres internos peligrosos.')
on conflict (id) do nothing;

insert into public.product_flavor_bases (product_id, flavor_base_id) values
    ('torta-vintage-frambuesa', 'vainilla'),
    ('torta-vintage-frambuesa', 'redvelvet'),
    ('torta-vintage-frambuesa', 'chocolate'),
    ('bento-cake-cherries', 'chocolate'),
    ('bento-cake-cherries', 'vainilla'),
    ('bento-cake-cherries', 'limon'),
    ('torta-floral-botanica', 'limon'),
    ('torta-floral-botanica', 'naranja'),
    ('torta-floral-botanica', 'vainilla'),
    ('cupcakes-rosas-champagne', 'redvelvet'),
    ('cupcakes-rosas-champagne', 'vainilla'),
    ('cupcakes-rosas-champagne', 'chocolate'),
    ('cookies-sablee-acuarela', 'vainilla'),
    ('cookies-sablee-acuarela', 'canela-nuez-moscada'),
    ('cookies-sablee-acuarela', 'limon'),
    ('box-celebracion-deluxe', 'mix-del-chef'),
    ('box-celebracion-deluxe', 'chocolate-lover'),
    ('box-celebracion-deluxe', 'frutal-vainilla'),
    ('torta-chocolate-ganache-supreme', 'chocolate'),
    ('torta-chocolate-ganache-supreme', 'marmoleado'),
    ('tartaletas-frutos-rojos', 'frutos-rojos'),
    ('tartaletas-frutos-rojos', 'lemon-pie-merengue-suizo'),
    ('torta-minimalista-bento-pasteles', 'vainilla'),
    ('torta-minimalista-bento-pasteles', 'redvelvet'),
    ('torta-infantil-osito-vintage', 'vainilla'),
    ('torta-infantil-osito-vintage', 'marmoleado'),
    ('torta-infantil-osito-vintage', 'chocolate')
on conflict do nothing;
