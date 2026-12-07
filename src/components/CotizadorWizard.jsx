import { useState } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, Calendar, ArrowRight, ArrowLeft, CheckCircle2, MessageCircle, Copy, Check, XCircle } from 'lucide-react';
import { CherryDoodle, SparkleDoodle } from './Doodles';
import { checkDateAvailability, getCalendarDays } from '../data/mockData';
import { TurnstileChallenge } from './TurnstileChallenge';
const productOptionDetails = {
    tortas: { name: 'Torta Personalizada', desc: 'Decorada en buttercream', icon: '🎂' },
    minicakes: { name: 'Mini Cake / Bento', desc: '1 a 3 porciones con packaging', icon: '🧁' },
    cupcakes: { name: 'Cupcakes de Autor', desc: 'Caja x 6 o 12 decorados', icon: '🧁' },
    cookies: { name: 'Cookies Decoradas', desc: 'Galletas glaseadas a mano', icon: '🍪' },
    boxes: { name: 'Box Dulce Regalo', desc: 'Mini cake + macarons + detalles', icon: '🎁' },
    postres: { name: 'Postres / Tartaletas', desc: 'Mesa dulce individual', icon: '🥧' },
};
const getInitialOptionId = (options, value) => options.find((option) => option.id === value || option.name === value)?.id ?? options[0]?.id ?? '';
const normalizeLabel = (label) => label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const getCustomFillingId = (label) => `custom-${normalizeLabel(label).replace(/[^a-z0-9]+/g, '-')}`;

export const CotizadorWizard = ({ sectionRef, categories = [], products = [], featuredBases = [], flavorBases = [], flavorFillings = [], availabilityByDate = {}, initialProduct = 'tortas', initialProductId = '', initialBase = 'Vainilla Francesa Clásica', initialFilling = 'Frambuesa Confitada Natural', initialReference = '', initialDate = '', visibleMonth, onQuoteSubmit, onVisibleMonthChange, onDateChange }) => {
    const initialCatalogProduct = products.find((product) => product.id === initialProductId);
    const initialCategory = initialCatalogProduct?.category ?? initialProduct;
    const initialFlavorOptions = initialCatalogProduct?.flavorsAvailable ?? featuredBases;
    const initialFillingOption = flavorFillings.find((filling) => filling.id === initialFilling || normalizeLabel(filling.name) === normalizeLabel(initialFilling));
    const customFillingId = initialFillingOption ? '' : getCustomFillingId(initialFilling);
    const productOptions = categories.map(({ id, title, description }) => ({
        id,
        ...(productOptionDetails[id] ?? { name: title, desc: description, icon: '🍰' })
    }));
    const [fallbackMonth] = useState(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1);
    });
    const [today] = useState(() => new Date());
    const month = visibleMonth || fallbackMonth;
    const calendarDays = getCalendarDays(month.getFullYear(), month.getMonth(), today, availabilityByDate);
    const monthLabel = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(month);
    const [step, setStep] = useState(1);
    const [copied, setCopied] = useState(false);
    const [orderSent, setOrderSent] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [submittedEstimate, setSubmittedEstimate] = useState(null);
    const [captchaToken, setCaptchaToken] = useState('');
    const [captchaResetSignal, setCaptchaResetSignal] = useState(0);
    // Form State
    const [productType, setProductType] = useState(initialCategory);
    const [selectedProductId, setSelectedProductId] = useState(initialCatalogProduct?.id ?? '');
    const [occasion, setOccasion] = useState('Cumpleaños');
    const [servings, setServings] = useState('15 a 20 porciones');
    const [flavorBase, setFlavorBase] = useState(getInitialOptionId(initialFlavorOptions, initialBase));
    const [flavorFilling, setFlavorFilling] = useState(initialFillingOption?.id ?? customFillingId);
    const [styleTheme, setStyleTheme] = useState('Vintage con volados (Lambeth)');
    const [colorPalette, setColorPalette] = useState('Rosa Chantilly & Crema Vainilla');
    const [cakeMessage, setCakeMessage] = useState('');
    const [clientName, setClientName] = useState('');
    const [clientPhone, setClientPhone] = useState('');
    const [extraNotes, setExtraNotes] = useState(initialReference ? `Inspiración: ${initialReference}` : '');
    const eventDate = initialDate || '';
    // Chequeo de disponibilidad de la fecha elegida
    const dateCheck = checkDateAvailability(eventDate, today, availabilityByDate);
    const selectedProduct = products.find((product) => product.id === selectedProductId);
    const selectedCategory = categories.find((category) => category.id === productType);
    const selectedProductName = selectedProduct?.name ?? selectedCategory?.title ?? productType;
    const flavorOptions = selectedProduct ? selectedProduct.flavorsAvailable : featuredBases;
    const flavorBaseName = flavorBases.find((flavor) => flavor.id === flavorBase)?.name ?? flavorOptions.find((flavor) => flavor.id === flavorBase)?.name ?? '';
    const flavorFillingName = flavorFillings.find((filling) => filling.id === flavorFilling)?.name ?? (flavorFilling === customFillingId ? initialFilling : '');
    const changeMonth = (amount) => onVisibleMonthChange?.(new Date(month.getFullYear(), month.getMonth() + amount, 1));
    const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    // Estimated Price Calculation
    const calculateEstimate = () => {
        const basePrice = selectedCategory?.quoteBasePrice ?? 0;
        let multiplier = 1;
        if (servings.includes('25 a 35'))
            multiplier = 1.4;
        else if (servings.includes('40+'))
            multiplier = 1.9;
        else if (servings.includes('6 a 10'))
            multiplier = 0.85;
        else if (servings.includes('1 a 3'))
            multiplier = 0.5;
        const minEstimate = Math.round(basePrice * multiplier);
        const maxEstimate = Math.round(minEstimate * 1.25);
        return { min: minEstimate, max: maxEstimate };
    };
    const estimate = calculateEstimate();
    const finalEstimate = submittedEstimate ?? estimate;
    const handleFinish = async (e) => {
        e.preventDefault();
        if (!eventDate)
            return;
        if (!captchaToken) {
            setSubmitError('Completa la verificación anti-spam antes de enviar la solicitud.');
            return;
        }
        const validation = checkDateAvailability(eventDate, today, availabilityByDate);
        if (!validation.isAvailable) return;
        setIsSubmitting(true);
        setSubmitError('');
        try {
            const result = await onQuoteSubmit({
                productType,
                productId: selectedProductId,
                occasion,
                servings,
                flavorBaseId: flavorBase,
                flavorFillingId: flavorFillings.some((filling) => filling.id === flavorFilling) ? flavorFilling : '',
                flavorFilling: flavorFillingName,
                styleTheme,
                colorPalette,
                eventDate,
                cakeMessage,
                clientName,
                clientPhone,
                extraNotes
            }, captchaToken);
            setSubmittedEstimate({ min: result.estimateMin, max: result.estimateMax });
            confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#C44E72', '#F7D5D9', '#F5C49D', '#FFF8F2'],
            });
            setOrderSent(true);
        } catch (error) {
            setSubmitError(error.message || 'No se pudo registrar la solicitud. Intenta de nuevo.');
        } finally {
            setIsSubmitting(false);
            setCaptchaToken('');
            setCaptchaResetSignal((current) => current + 1);
        }
    };
    const generateWhatsAppMessage = () => {
        return encodeURIComponent(`¡Hola Sofi de Dulce Idea! 🌸🧁\n\n` +
            `Me gustaría solicitar la cotización formal de un pedido para mi celebración:\n\n` +
            `🍰 *Producto:* ${selectedProductName}\n` +
            `🎉 *Ocasión:* ${occasion}\n` +
            `👥 *Porciones:* ${servings}\n` +
            `🌾 *Bizcocho:* ${flavorBaseName}\n` +
            `🍓 *Relleno:* ${flavorFillingName}\n` +
            `🎨 *Estilo:* ${styleTheme}\n` +
            `🎀 *Paleta:* ${colorPalette}\n` +
            `📅 *Fecha requerida:* ${eventDate || 'A coordinar'}\n` +
            `✍️ *Mensaje en pastel:* ${cakeMessage || 'Sin dedicatoria por ahora'}\n` +
            `👤 *Cliente:* ${clientName || 'Cliente interesado'}\n` +
            (clientPhone ? `📱 *Teléfono:* ${clientPhone}\n` : '') +
            (extraNotes ? `📝 *Notas / Referencia:* ${extraNotes}\n\n` : '\n') +
            `💰 *Presupuesto estimado:* ${finalEstimate.min} a ${finalEstimate.max} Bs.\n\n` +
            `¿Tienen disponibilidad en agenda para esta fecha? ¡Muchas gracias!`);
    };
    const handleCopySummary = () => {
        const text = decodeURIComponent(generateWhatsAppMessage());
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
    };
    const occasionOptions = [
        'Cumpleaños',
        'Aniversario / Pareja',
        'Boda Civil / Matrimonio',
        'Baby Shower / Revelación',
        'Graduación / Logro',
        'Bautizo / Primera Comunión',
        'Regalo sorpresa',
        'Evento corporativo',
    ];
    const servingOptions = [
        { label: 'Bento íntimo (1-3 pax)', value: '1 a 3 porciones (Bento)' },
        { label: 'Pequeña (6-10 personas)', value: '6 a 10 porciones' },
        { label: 'Mediana (15-20 personas)', value: '15 a 20 porciones' },
        { label: 'Grande (25-35 personas)', value: '25 a 35 porciones' },
        { label: '2 Pisos (40+ personas)', value: '40+ personas (2 Pisos)' },
    ];
    const styleOptions = [
        'Vintage con volados (Lambeth)',
        'Minimalista Bento coreano',
        'Floral con flores prensadas/naturales',
        'Infantil tierno modelado',
        'Moderno texturizado & pan de oro',
        'Coquette con lazos y cerezas',
    ];
    const paletteOptions = [
        'Rosa Chantilly & Crema Vainilla',
        'Blanco Marfil & Detalles Oro',
        'Pasteles Mixtos (Lila, Durazno, Rosa)',
        'Tonos Cálidos (Chocolate, Latte, Nuez)',
        'Tonos Botánicos (Verde Eucalipto & Blanco)',
        'Colorido festivo y alegre',
    ];
    return (<section ref={sectionRef} id="cotizador" className="py-20 lg:py-28 bg-[#FFF8F2] relative">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="font-caveat text-2xl text-[#C44E72] font-bold">
              Diseña tu pedido a tu medida
            </span>
            <SparkleDoodle className="w-5 h-5 text-[#F5C49D]"/>
          </div>

          <h2 className="font-fraunces text-3xl sm:text-4xl lg:text-5xl font-bold text-[#432818] tracking-tight mb-4">
            Cotizador Guiado
          </h2>

          <p className="text-base sm:text-lg text-[#432818]/80 font-medium">
            Completa este formulario interactivo. Al final obtendrás un presupuesto estimado 
            y podrás enviar todos los datos con un solo clic a nuestro WhatsApp sin confusiones.
          </p>
        </div>

        {/* Wizard Container */}
        <div className="bg-white rounded-[36px] border border-[#F7D5D9] shadow-xl overflow-hidden">
          
          {/* Top Progress Bar */}
          <div className="bg-[#FFF8F2] px-6 sm:px-10 py-5 border-b border-[#F7D5D9] flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-4">
              {[1, 2, 3, 4].map((i) => (<div key={i} className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${step === i
                ? 'bg-[#C44E72] text-white shadow-xs'
                : step > i
                    ? 'bg-[#432818] text-white'
                    : 'bg-[#F2E6DA] text-[#8A645A]'}`}>
                    {step > i ? '✓' : i}
                  </div>
                  <span className="text-xs font-semibold text-[#432818] hidden sm:inline">
                    {i === 1 && 'Producto'}
                    {i === 2 && 'Porciones & Sabor'}
                    {i === 3 && 'Estilo & Colores'}
                    {i === 4 && 'Fecha & Contacto'}
                  </span>
                  {i < 4 && <div className="w-4 sm:w-8 h-0.5 bg-[#F2E6DA]"/>}
                </div>))}
            </div>

            {/* Live Price Pill */}
            <div className="hidden sm:flex items-center gap-1.5 bg-[#FBE8EC] px-3.5 py-1.5 rounded-full border border-[#F7D5D9]">
              <span className="text-[11px] font-bold text-[#8A645A]">Estimado:</span>
              <span className="text-xs font-bold text-[#C44E72]">
                {finalEstimate.min} - {finalEstimate.max} Bs.
              </span>
            </div>
          </div>

          {/* Form Content */}
          <div className="p-6 sm:p-10">
            {!orderSent ? (<form onSubmit={handleFinish}>
                
                {/* STEP 1: Producto & Ocasión */}
                {step === 1 && (<div className="space-y-8 animate-fadeIn">
                    <div>
                      <h3 className="font-fraunces text-2xl font-bold text-[#432818] mb-1">
                        Paso 1: ¿Qué quieres encargar?
                      </h3>
                      <p className="text-xs sm:text-sm text-[#8A645A]">
                        Selecciona el formato principal para tu celebración.
                      </p>
                    </div>

                    <fieldset className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      <legend className="sr-only">Formato principal del pedido</legend>
                      {productOptions.map((opt) => (<button key={opt.id} type="button" aria-pressed={productType === opt.id} onClick={() => {
                          setProductType(opt.id);
                          setSelectedProductId('');
                          if (!featuredBases.some((flavor) => flavor.id === flavorBase)) setFlavorBase(featuredBases[0]?.id ?? '');
                      }} className={`p-4 rounded-2xl border text-left transition-all ${productType === opt.id
                        ? 'bg-[#FBE8EC] border-[#C44E72] shadow-sm'
                        : 'bg-[#FFF8F2] hover:bg-white border-[#F2E6DA]'}`}>
                          <div className="text-2xl mb-1">{opt.icon}</div>
                          <p className="font-fraunces text-base font-bold text-[#432818]">
                            {opt.name}
                          </p>
                          <p className="text-xs text-[#8A645A]">{opt.desc}</p>
                        </button>))}
                    </fieldset>

                    <fieldset>
                      <legend className="block font-fraunces text-base font-bold text-[#432818] mb-2">
                        ¿Qué ocasión estás celebrando?
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {occasionOptions.map((occ) => (<button key={occ} type="button" aria-pressed={occasion === occ} onClick={() => setOccasion(occ)} className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all ${occasion === occ
                        ? 'bg-[#C44E72] text-white shadow-xs'
                        : 'bg-[#FFF8F2] text-[#432818] border border-[#F2E6DA] hover:bg-[#FBE8EC]'}`}>
                            {occ}
                          </button>))}
                      </div>
                    </fieldset>

                    <div className="flex justify-end pt-4">
                      <button type="button" onClick={() => setStep(2)} className="inline-flex items-center gap-2 bg-[#C44E72] hover:bg-[#AB3A5D] text-white px-7 py-3.5 rounded-full font-bold text-sm shadow-md transition-all">
                        <span>Siguiente: Porciones y Sabores</span>
                        <ArrowRight className="w-4 h-4"/>
                      </button>
                    </div>
                  </div>)}

                {/* STEP 2: Porciones & Sabores */}
                {step === 2 && (<div className="space-y-8 animate-fadeIn">
                    <div>
                      <h3 className="font-fraunces text-2xl font-bold text-[#432818] mb-1">
                        Paso 2: Tamaño y Sabores
                      </h3>
                      <p className="text-xs sm:text-sm text-[#8A645A]">
                        Define la cantidad de comensales y la combinación de bizcocho y relleno.
                      </p>
                    </div>

                    <fieldset>
                      <legend className="block font-fraunces text-base font-bold text-[#432818] mb-2">
                        Cantidad de porciones deseadas:
                      </legend>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {servingOptions.map((srv) => (<button key={srv.value} type="button" aria-pressed={servings === srv.value} onClick={() => setServings(srv.value)} className={`p-3.5 rounded-2xl border text-left transition-all ${servings === srv.value
                        ? 'bg-[#FBE8EC] border-[#C44E72] font-bold text-[#C44E72]'
                        : 'bg-[#FFF8F2] hover:bg-white border-[#F2E6DA] text-[#432818]'}`}>
                            <p className="text-xs font-bold">{srv.label}</p>
                          </button>))}
                      </div>
                    </fieldset>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="quote-flavor-base" className="block font-fraunces text-sm font-bold text-[#432818] mb-2">
                          Sabor de Bizcocho:
                        </label>
                        <select id="quote-flavor-base" value={flavorBase} onChange={(e) => setFlavorBase(e.target.value)} className="w-full bg-[#FFF8F2] border border-[#F7D5D9] rounded-2xl p-3 text-xs sm:text-sm text-[#432818] focus:outline-none focus:ring-2 focus:ring-[#C44E72]/40">
                          {flavorOptions.map((flavor) => <option key={flavor.id} value={flavor.id}>{flavor.name}</option>)}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="quote-flavor-filling" className="block font-fraunces text-sm font-bold text-[#432818] mb-2">
                          Relleno Principal:
                        </label>
                        <select id="quote-flavor-filling" value={flavorFilling} onChange={(e) => setFlavorFilling(e.target.value)} className="w-full bg-[#FFF8F2] border border-[#F7D5D9] rounded-2xl p-3 text-xs sm:text-sm text-[#432818] focus:outline-none focus:ring-2 focus:ring-[#C44E72]/40">
                          {customFillingId && <option value={customFillingId}>{initialFilling}</option>}
                          {flavorFillings.map((filling) => <option key={filling.id} value={filling.id}>{filling.name}</option>)}
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-between pt-4">
                      <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8A645A] hover:text-[#432818] px-4 py-2">
                        <ArrowLeft className="w-4 h-4"/>
                        <span>Volver</span>
                      </button>

                      <button type="button" onClick={() => setStep(3)} className="inline-flex items-center gap-2 bg-[#C44E72] hover:bg-[#AB3A5D] text-white px-7 py-3.5 rounded-full font-bold text-sm shadow-md transition-all">
                        <span>Siguiente: Estilo y Colores</span>
                        <ArrowRight className="w-4 h-4"/>
                      </button>
                    </div>
                  </div>)}

                {/* STEP 3: Estilo & Paleta */}
                {step === 3 && (<div className="space-y-8 animate-fadeIn">
                    <div>
                      <h3 className="font-fraunces text-2xl font-bold text-[#432818] mb-1">
                        Paso 3: Estética y Paleta de Colores
                      </h3>
                      <p className="text-xs sm:text-sm text-[#8A645A]">
                        Elige la línea visual que mejor combine con tu evento.
                      </p>
                    </div>

                    <fieldset>
                      <legend className="block font-fraunces text-base font-bold text-[#432818] mb-2">
                        Estilo decorativo:
                      </legend>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {styleOptions.map((st) => (<button key={st} type="button" aria-pressed={styleTheme === st} onClick={() => setStyleTheme(st)} className={`p-3.5 rounded-2xl border text-left transition-all ${styleTheme === st
                        ? 'bg-[#FBE8EC] border-[#C44E72] font-bold text-[#C44E72]'
                        : 'bg-[#FFF8F2] hover:bg-white border-[#F2E6DA] text-[#432818]'}`}>
                            <p className="text-xs">{st}</p>
                          </button>))}
                      </div>
                    </fieldset>

                    <fieldset>
                      <legend className="block font-fraunces text-base font-bold text-[#432818] mb-2">
                        Paleta cromática deseada:
                      </legend>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {paletteOptions.map((pal) => (<button key={pal} type="button" aria-pressed={colorPalette === pal} onClick={() => setColorPalette(pal)} className={`p-3.5 rounded-2xl border text-left transition-all ${colorPalette === pal
                        ? 'bg-[#FBE8EC] border-[#C44E72] font-bold text-[#C44E72]'
                        : 'bg-[#FFF8F2] hover:bg-white border-[#F2E6DA] text-[#432818]'}`}>
                            <p className="text-xs">{pal}</p>
                          </button>))}
                      </div>
                    </fieldset>

                    <div className="flex justify-between pt-4">
                      <button type="button" onClick={() => setStep(2)} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8A645A] hover:text-[#432818] px-4 py-2">
                        <ArrowLeft className="w-4 h-4"/>
                        <span>Volver</span>
                      </button>

                      <button type="button" onClick={() => setStep(4)} className="inline-flex items-center gap-2 bg-[#C44E72] hover:bg-[#AB3A5D] text-white px-7 py-3.5 rounded-full font-bold text-sm shadow-md transition-all">
                        <span>Siguiente: Fecha y Datos</span>
                        <ArrowRight className="w-4 h-4"/>
                      </button>
                    </div>
                  </div>)}

                {/* STEP 4: Fecha, Dedicatoria & Contacto con Validación de Disponibilidad */}
                {step === 4 && (<div className="space-y-6 animate-fadeIn">
                    <div>
                      <h3 className="font-fraunces text-2xl font-bold text-[#432818] mb-1">
                        Paso 4: Fecha y Datos de Contacto
                      </h3>
                      <p className="text-xs sm:text-sm text-[#8A645A]">
                        La disponibilidad de la agenda del taller debe confirmarse antes de enviar.
                      </p>
                    </div>

                    {/* Quick Date Selector */}
                    <div className="bg-[#FFF8F2] p-4.5 rounded-3xl border border-[#F2E6DA]">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-[#C44E72]"/>
                          <span className="text-xs font-bold text-[#432818]">
                            Selección rápida • <span style={{ textTransform: 'capitalize' }}>{monthLabel}</span>
                          </span>
                        </div>
                        <span className="text-[11px] text-[#8A645A] hidden sm:inline">
                          Fechas pasadas y días llenos no seleccionables
                        </span>
                      </div>

                      <div className="flex items-center justify-between mb-3">
                        <button type="button" onClick={() => changeMonth(-1)} aria-label="Mes anterior" className="p-1.5 rounded-full border border-[#F2E6DA] hover:bg-[#FBE8EC]">
                          <ArrowLeft className="w-4 h-4"/>
                        </button>
                        <span style={{ textTransform: 'capitalize' }} className="text-[11px] font-semibold text-[#8A645A]">{monthLabel}</span>
                        <button type="button" onClick={() => changeMonth(1)} aria-label="Mes siguiente" className="p-1.5 rounded-full border border-[#F2E6DA] hover:bg-[#FBE8EC]">
                          <ArrowRight className="w-4 h-4"/>
                        </button>
                      </div>

                      <div role="group" aria-label="Selección rápida de fecha" className="grid grid-cols-6 sm:grid-cols-10 gap-1.5 max-h-36 overflow-y-auto pr-1">
                        {calendarDays.map((slot) => {
                    const isDisabled = slot.isPast || slot.status === 'busy';
                    const isSelected = eventDate === slot.dateStr;
                    const statusClass = slot.status === 'busy'
                        ? 'bg-rose-50 text-rose-700 border-rose-200 cursor-not-allowed'
                        : slot.status === 'past'
                            ? 'bg-[#FFF8F2] text-[#8A645A] border-[#F2E6DA] cursor-not-allowed'
                        : isSelected
                            ? 'bg-[#C44E72] text-white border-[#C44E72] shadow-sm scale-105'
                            : slot.status === 'few'
                                ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 cursor-pointer'
                                : slot.status === 'available'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 cursor-pointer'
                                    : 'bg-[#FFF8F2] text-[#8A645A] border-[#F2E6DA] hover:bg-[#FBE8EC] cursor-pointer';
                    return (<button key={slot.dateStr} type="button" disabled={isDisabled} aria-pressed={isSelected} aria-label={`${slot.dateStr}: ${slot.badgeText}`} title={slot.badgeText} style={slot.isPast ? { cursor: 'not-allowed' } : undefined} onClick={() => {
                            if (!isDisabled) {
                                onDateChange?.(slot.dateStr);
                            }
                        }} className={`p-2 rounded-xl text-center border text-[11px] font-bold transition-all ${statusClass}`}>
                              <div>{slot.day}</div>
                              <div className="text-[8px] font-normal leading-tight">
                                {slot.isPast ? 'Pasado' : slot.status === 'busy' ? 'Lleno' : slot.status === 'few' ? `${slot.spotsRemaining} cupos` : slot.status === 'unconfirmed' ? 'A confirmar' : `${slot.spotsRemaining} cupos*`}
                              </div>
                            </button>);
                })}
                      </div>
                      <p className="text-[10px] text-[#8A645A] mt-2">Los cupos publicados se actualizan desde el taller. Solicitar una cotización no los descuenta; solo la confirmación del pedido reserva capacidad.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Date input with active validation */}
                      <div>
                        <label htmlFor="quote-event-date" className="block text-xs font-bold text-[#432818] mb-1.5">
                          Fecha del evento / entrega: *
                        </label>
                        <input id="quote-event-date" type="date" required min={minDate} value={eventDate} onChange={(e) => {
                            onDateChange?.(e.target.value);
                        }} className={`w-full rounded-2xl p-3 text-xs sm:text-sm text-[#432818] focus:outline-none transition-all ${!dateCheck.isAvailable && eventDate
                    ? 'bg-rose-50 border-2 border-rose-400 focus:ring-2 focus:ring-rose-300'
                    : 'bg-[#FFF8F2] border border-[#F7D5D9] focus:ring-2 focus:ring-[#C44E72]/40'}`}/>
                        <p className="text-[10px] text-[#8A645A] mt-1">
                          * Recuerda solicitar con 5 a 7 días de anticipación mínima.
                        </p>

                        {/* Status Message for the Date */}
                        {!dateCheck.isAvailable && eventDate ? (<div role="status" className="p-3.5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 text-xs flex items-start gap-2.5 mt-2.5 shadow-xs animate-fadeIn">
                            <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5"/>
                            <div>
                              <p className="font-bold text-rose-800">Fecha no disponible</p>
                              <p className="text-rose-700 font-medium mt-0.5">{dateCheck.message}</p>
                            </div>
                          </div>) : dateCheck.status === 'unconfirmed' && eventDate ? (<div role="status" className="p-2.5 rounded-2xl bg-[#FFF8F2] border border-[#F2E6DA] text-[#8A645A] text-xs flex items-center gap-2 mt-2 shadow-xs animate-fadeIn">
                            <Calendar className="w-4 h-4 shrink-0"/>
                            <span className="font-semibold">{dateCheck.message}</span>
                          </div>) : dateCheck.isAvailable && eventDate ? (<div role="status" className="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 mt-2 shadow-xs animate-fadeIn">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0"/>
                            <span className="font-semibold">{dateCheck.message}</span>
                          </div>) : null}
                      </div>

                      <div>
                        <label htmlFor="quote-cake-message" className="block text-xs font-bold text-[#432818] mb-1.5">
                          Frase o dedicatoria escrita en el pastel:
                        </label>
                        <input id="quote-cake-message" type="text" placeholder="Ej: ¡Feliz Cumpleaños Cami! (o sin dedicatoria)" value={cakeMessage} onChange={(e) => setCakeMessage(e.target.value)} className="w-full bg-[#FFF8F2] border border-[#F7D5D9] rounded-2xl p-3 text-xs sm:text-sm text-[#432818] focus:outline-none focus:ring-2 focus:ring-[#C44E72]/40"/>
                      </div>

                      <div>
                        <label htmlFor="quote-client-name" className="block text-xs font-bold text-[#432818] mb-1.5">
                          Tu nombre y apellido: *
                        </label>
                        <input id="quote-client-name" type="text" required placeholder="Tu nombre completo" value={clientName} onChange={(e) => setClientName(e.target.value)} className="w-full bg-[#FFF8F2] border border-[#F7D5D9] rounded-2xl p-3 text-xs sm:text-sm text-[#432818] focus:outline-none focus:ring-2 focus:ring-[#C44E72]/40"/>
                      </div>

                      <div>
                        <label htmlFor="quote-client-phone" className="block text-xs font-bold text-[#432818] mb-1.5">
                          Número de WhatsApp:
                        </label>
                        <input id="quote-client-phone" type="tel" placeholder="Ej: +52 55 1234 5678" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} className="w-full bg-[#FFF8F2] border border-[#F7D5D9] rounded-2xl p-3 text-xs sm:text-sm text-[#432818] focus:outline-none focus:ring-2 focus:ring-[#C44E72]/40"/>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="quote-extra-notes" className="block text-xs font-bold text-[#432818] mb-1.5">
                        Notas adicionales, temática específica o link a fotos de referencia:
                      </label>
                      <textarea id="quote-extra-notes" rows={3} placeholder="Cuéntanos cualquier detalle especial, alergias o referencias de fotos de nuestra galería/Pinterest..." value={extraNotes} onChange={(e) => setExtraNotes(e.target.value)} className="w-full bg-[#FFF8F2] border border-[#F7D5D9] rounded-2xl p-3 text-xs sm:text-sm text-[#432818] focus:outline-none focus:ring-2 focus:ring-[#C44E72]/40"/>
                    </div>

                    <TurnstileChallenge onToken={setCaptchaToken} resetSignal={captchaResetSignal}/>

                    {submitError && (<p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">{submitError}</p>)}

                    {/* Resumen Card Before Finish */}
                    <div className="bg-[#FFF8F2] p-5 rounded-2xl border border-[#F2E6DA] flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#8A645A] font-semibold">Resumen de tu diseño:</p>
                        <p className="font-fraunces text-base font-bold text-[#432818] break-words">
                          {selectedProductName} • {servings}
                        </p>
                        <p className="text-xs text-[#432818] break-words">
                          {flavorBaseName} con {flavorFillingName} • {styleTheme} • {colorPalette}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] text-[#8A645A]">Rango estimado:</p>
                        <p className="font-fraunces text-xl font-bold text-[#C44E72]">
                          {finalEstimate.min} a {finalEstimate.max} Bs.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
                      <button type="button" onClick={() => setStep(3)} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8A645A] hover:text-[#432818] px-4 py-2">
                        <ArrowLeft className="w-4 h-4"/>
                        <span>Volver</span>
                      </button>

                      <div className="flex flex-col items-end">
                        <button type="submit" id="submit-quote-btn" disabled={!dateCheck.isAvailable || !eventDate || !clientName || !captchaToken || isSubmitting} className={`inline-flex items-center gap-2 px-9 py-4 rounded-full font-bold text-base shadow-lg transition-all ${!dateCheck.isAvailable || !eventDate || !clientName || !captchaToken || isSubmitting
                    ? 'bg-[#F2E6DA] text-[#8A645A] cursor-not-allowed opacity-75 shadow-none'
                    : 'bg-[#C44E72] hover:bg-[#AB3A5D] text-white hover:shadow-xl transform hover:-translate-y-0.5 cursor-pointer'}`}>
                          <Sparkles className="w-5 h-5 text-[#F5C49D]"/>
                          <span>{isSubmitting ? 'Registrando solicitud...' : 'Quiero cotizar mi pedido'}</span>
                        </button>
                        {!dateCheck.isAvailable && eventDate && (<p className="text-[11px] font-bold text-rose-700 mt-2">
                            ⚠️ {dateCheck.message}
                          </p>)}
                      </div>
                    </div>
                  </div>)}

              </form>) : (
        /* ORDER READY - WHATSAPP INTEGRATION & CONFIRMATION */
        <div className="text-center py-8 max-w-xl mx-auto animate-fadeIn">
                <div className="w-20 h-20 mx-auto rounded-full bg-[#FBE8EC] border-2 border-[#F7D5D9] flex items-center justify-center mb-6">
                  <CherryDoodle className="w-12 h-12"/>
                </div>

                <span className="badge-artesanal bg-[#C44E72] text-white mb-3">
                  ¡Cotización estructurada lista!
                </span>

                <h3 className="font-fraunces text-3xl font-bold text-[#432818] mb-3">
                  ¡Tu dulce idea está lista para enviarse!
                </h3>

                <p className="text-sm text-[#432818]/80 leading-relaxed mb-6">
                  Hemos organizado todas tus especificaciones en un mensaje claro y ordenado.
                  Haz clic a continuación para enviarlo directamente a nuestro WhatsApp oficial 
                  y confirmar la disponibilidad de tu fecha.
                </p>

                {/* Estimate Card */}
                <div className="bg-[#FFF8F2] p-6 rounded-3xl border border-[#F7D5D9] text-left mb-8 shadow-xs">
                  <div className="flex justify-between items-center border-b border-[#F2E6DA] pb-3 mb-3">
                    <span className="text-xs font-bold text-[#8A645A]">Producto:</span>
                    <span className="text-xs font-bold text-[#432818] text-right">{selectedProductName}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-[#F2E6DA] pb-3 mb-3">
                    <span className="text-xs font-bold text-[#8A645A]">Porciones:</span>
                    <span className="text-xs font-bold text-[#432818]">{servings}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-[#F2E6DA] pb-3 mb-3">
                    <span className="text-xs font-bold text-[#8A645A]">Sabores:</span>
                    <span className="text-xs font-bold text-[#432818] text-right">{flavorBaseName} con {flavorFillingName}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-[#F2E6DA] pb-3 mb-3">
                    <span className="text-xs font-bold text-[#8A645A]">Ocasión:</span>
                    <span className="text-xs font-bold text-[#432818] text-right">{occasion}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-[#F2E6DA] pb-3 mb-3">
                    <span className="text-xs font-bold text-[#8A645A]">Estilo y paleta:</span>
                    <span className="text-xs font-bold text-[#432818] text-right">{styleTheme} • {colorPalette}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-[#F2E6DA] pb-3 mb-3">
                    <span className="text-xs font-bold text-[#8A645A]">Dedicatoria:</span>
                    <span className="text-xs font-bold text-[#432818] text-right">{cakeMessage || 'Sin dedicatoria por ahora'}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-[#F2E6DA] pb-3 mb-3">
                    <span className="text-xs font-bold text-[#8A645A]">Fecha del evento:</span>
                    <span className="text-xs font-bold text-[#C44E72]">{eventDate || 'Por coordinar'}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-[#F2E6DA] pb-3 mb-3">
                    <span className="text-xs font-bold text-[#8A645A]">Disponibilidad:</span>
                    <span className="text-xs font-bold text-[#432818] text-right">{dateCheck.message}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-[#F2E6DA] pb-3 mb-3">
                    <span className="text-xs font-bold text-[#8A645A]">Cliente:</span>
                    <span className="text-xs font-bold text-[#432818] text-right">{clientName}</span>
                  </div>
                  {clientPhone && (<div className="flex justify-between items-center border-b border-[#F2E6DA] pb-3 mb-3">
                    <span className="text-xs font-bold text-[#8A645A]">WhatsApp:</span>
                    <span className="text-xs font-bold text-[#432818] text-right">{clientPhone}</span>
                  </div>)}
                  {extraNotes && (<div className="flex justify-between items-center border-b border-[#F2E6DA] pb-3 mb-3">
                    <span className="text-xs font-bold text-[#8A645A]">Notas / referencia:</span>
                    <span className="text-xs font-bold text-[#432818] text-right">{extraNotes}</span>
                  </div>)}
                  <div className="flex justify-between items-center pt-1">
                    <span className="text-xs font-bold text-[#8A645A]">Presupuesto preliminar:</span>
                    <span className="font-fraunces text-lg font-bold text-[#C44E72]">{finalEstimate.min} a {finalEstimate.max} Bs.</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <a href={`https://wa.me/59178889900?text=${generateWhatsAppMessage()}`} target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[#25D366] hover:bg-[#20bd5a] text-white px-8 py-4 rounded-full font-bold text-sm shadow-md hover:shadow-lg transition-all">
                    <MessageCircle className="w-5 h-5"/>
                    <span>Enviar cotización por WhatsApp</span>
                  </a>

                  <button type="button" onClick={handleCopySummary} className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-[#FBE8EC] text-[#432818] border border-[#F7D5D9] px-6 py-4 rounded-full font-bold text-sm shadow-xs transition-all">
                    {copied ? <Check className="w-4 h-4 text-[#C44E72]"/> : <Copy className="w-4 h-4 text-[#8A645A]"/>}
                    <span>{copied ? '¡Copiado al portapapeles!' : 'Copiar texto'}</span>
                  </button>
                </div>

                <div className="mt-6">
                  <button type="button" onClick={() => {
                setOrderSent(false);
                setStep(1);
            }} className="text-xs text-[#8A645A] hover:text-[#C44E72] font-semibold underline">
                    Modificar especificaciones o armar otro pedido
                  </button>
                </div>
              </div>)}
          </div>

        </div>

      </div>
    </section>);
};
