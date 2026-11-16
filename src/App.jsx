import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { AboutSection } from './components/AboutSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { FaqSection } from './components/FaqSection';
import { CtaFinalSection } from './components/CtaFinalSection';
import { CategoriesSection } from './components/CategoriesSection';
import { MenuSection } from './components/MenuSection';
import { FlavorsSection } from './components/FlavorsSection';
import { GallerySection } from './components/GallerySection';
import { ProcessSection } from './components/ProcessSection';
import { AvailabilitySection } from './components/AvailabilitySection';
import { CotizadorWizard } from './components/CotizadorWizard';
import { PageNavigationBanner } from './components/PageNavigationBanner';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { AdminPanel } from './components/AdminPanel';
import { ArrowLeft, ArrowRight, Cake, Sparkles } from 'lucide-react';
import { getPublicData, submitQuote } from './data/supabaseRepository';

export default function App() {
    const [activePage, setActivePage] = useState('inicio');
    const [selectedCategory, setSelectedCategory] = useState('todos');
    const [wizardProduct, setWizardProduct] = useState('tortas');
    const [wizardProductId, setWizardProductId] = useState('');
    const [wizardBase, setWizardBase] = useState('Vainilla Francesa Clásica');
    const [wizardFilling, setWizardFilling] = useState('Frambuesa Confitada Natural');
    const [wizardReference, setWizardReference] = useState('');
    const [wizardDate, setWizardDate] = useState('');
    const [calendarMonth, setCalendarMonth] = useState(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1);
    });
    const [publicData, setPublicData] = useState(null);
    const [dataLoadState, setDataLoadState] = useState('loading');
    const [dataError, setDataError] = useState('');
    const [pendingAnchor, setPendingAnchor] = useState(null);

    const aboutRef = useRef(null);
    const testimonialsRef = useRef(null);
    const faqRef = useRef(null);
    const menuRef = useRef(null);
    const quoteRef = useRef(null);

    const refreshPublicData = useCallback(async () => {
        setDataLoadState('loading');
        setDataError('');
        try {
            const data = await getPublicData();
            setPublicData(data);
            setDataLoadState('ready');
        } catch (error) {
            setDataError(error.message || 'No se pudieron cargar los datos de Dulce Idea.');
            setDataLoadState('error');
        }
    }, []);

    useEffect(() => {
        let mounted = true;
        getPublicData()
            .then((data) => {
                if (!mounted) return;
                setPublicData(data);
                setDataLoadState('ready');
            })
            .catch((error) => {
                if (!mounted) return;
                setDataError(error.message || 'No se pudieron cargar los datos de Dulce Idea.');
                setDataLoadState('error');
            });
        return () => {
            mounted = false;
        };
    }, []);

    const availabilityByDate = useMemo(
        () => Object.fromEntries((publicData?.availability ?? []).map((item) => [item.availableDate, item])),
        [publicData]
    );

    const getAnchorRef = useCallback((anchor) => {
        const refs = {
            nosotros: aboutRef,
            testimonios: testimonialsRef,
            faq: faqRef,
            menu: menuRef,
            cotizador: quoteRef,
        };
        return refs[anchor] ?? null;
    }, []);

    const scrollToAnchor = useCallback((anchor) => {
        const targetRef = getAnchorRef(anchor);
        if (targetRef?.current) {
            targetRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return true;
        }
        return false;
    }, [getAnchorRef]);

    useEffect(() => {
        if (!pendingAnchor) return;
        const frameId = window.requestAnimationFrame(() => {
            scrollToAnchor(pendingAnchor);
            setPendingAnchor(null);
        });
        return () => window.cancelAnimationFrame(frameId);
    }, [activePage, pendingAnchor, scrollToAnchor]);

    useEffect(() => {
        const parseHash = () => {
            const hash = window.location.hash.replace('#', '').toLowerCase();
            if (!hash || hash === 'inicio') {
                setActivePage('inicio');
                setPendingAnchor(null);
            }
            else if (hash === 'menu' || hash === 'sabores' || hash === 'categorias' || hash === 'menu-sabores') {
                setActivePage('menu-sabores');
                setPendingAnchor(hash === 'menu' ? 'menu' : null);
            }
            else if (hash === 'galeria' || hash === 'inspiracion') {
                setActivePage('inspiracion');
                setPendingAnchor(null);
            }
            else if (hash === 'proceso' || hash === 'como-pedir') {
                setActivePage('como-pedir');
                setPendingAnchor(null);
            }
            else if (hash === 'cotizador' || hash === 'disponibilidad' || hash === 'cotizar-disponibilidad') {
                setActivePage('cotizar-disponibilidad');
                setPendingAnchor(hash === 'cotizador' ? 'cotizador' : null);
            }
            else if (hash === 'admin' || hash === 'administracion') {
                setActivePage('admin');
                setPendingAnchor(null);
            }
            else if (hash === 'nosotros' || hash === 'faq' || hash === 'testimonios') {
                setActivePage('inicio');
                setPendingAnchor(hash);
            }
        };
        parseHash();
        window.addEventListener('hashchange', parseHash);
        return () => window.removeEventListener('hashchange', parseHash);
    }, []);

    const handleNavigate = (page, anchor) => {
        setActivePage(page);
        setPendingAnchor(anchor ?? null);
        window.location.hash = anchor || page;
        if (!anchor) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handleSelectCategoryFromHome = (catId) => {
        setSelectedCategory(catId);
        setPendingAnchor('menu');
        window.location.hash = 'menu';
    };

    const handleQuoteCategory = (catId) => {
        if (publicData?.categories.some((category) => category.id === catId)) {
            setWizardProduct(catId);
            setWizardProductId('');
        }
        handleNavigate('cotizar-disponibilidad', 'cotizador');
    };

    const handleSelectProductForQuote = (product) => {
        setWizardProduct(product.category);
        setWizardProductId(product.id);
        if (product.flavorsAvailable.length > 0) setWizardBase(product.flavorsAvailable[0].id);
        handleNavigate('cotizar-disponibilidad', 'cotizador');
    };

    const handlePreselectFlavors = (base, filling) => {
        setWizardBase(base);
        setWizardFilling(filling);
        setWizardProductId('');
        handleNavigate('cotizar-disponibilidad', 'cotizador');
    };

    const handleUseReferenceForQuote = (referenceTitle) => {
        setWizardReference(referenceTitle);
        handleNavigate('cotizar-disponibilidad', 'cotizador');
    };
    const handleSelectDate = (dateStr) => {
        setWizardDate(dateStr);
        if (!dateStr) return;
        const [year, month] = dateStr.split('-').map(Number);
        setCalendarMonth(new Date(year, month - 1, 1));
    };
    const handleQuoteSubmit = useCallback((quote, captchaToken) => submitQuote(quote, captchaToken), []);
    return (<div className="min-h-screen bg-[#FFF8F2] text-[#432818] font-sans selection:bg-[#F7D5D9] selection:text-[#432818] flex flex-col justify-between">
      {/* Sticky Header with 5 Page Tabs */}
      <Navbar activePage={activePage} onNavigate={handleNavigate} onOpenOrderModal={() => handleNavigate('cotizar-disponibilidad', 'cotizador')}/>

      {/* Main Content Area */}
      <main className="grow">
        {/* Secondary Page Breadcrumb Banner */}
        <PageNavigationBanner currentPage={activePage} onNavigate={handleNavigate}/>

        {/* =========================================================================
            HOJITA 1: INICIO (Hero + Nosotros + Testimonios + FAQ + CTA Final)
            "pon nosotros después de inicio, FAQ esta bien, se queda en el inicio"
        ========================================================================== */}
        {activePage === 'inicio' && (<div key="page-inicio" className="animate-fadeIn">
            {/* 1. Hero */}
            <Hero onNavigate={handleNavigate}/>

            {/* Quick Teaser Strip between Hero & Nosotros */}
            <div className="bg-[#FBE8EC]/60 py-6 border-y border-[#F2E6DA]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white rounded-xl shadow-xs text-[#C44E72]">
                    <Cake className="w-5 h-5"/>
                  </div>
                  <p className="text-xs sm:text-sm text-[#432818] font-semibold">
                    ¿Buscás nuestro catálogo o querés inspirarte con fotos de diseños?
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => handleNavigate('menu-sabores')} className="text-xs font-bold text-[#C44E72] hover:text-[#a63d5d] bg-white px-4 py-2 rounded-full border border-[#F7D5D9] shadow-xs cursor-pointer">
                    Ver Menú & Sabores →
                  </button>
                  <button type="button" onClick={() => handleNavigate('inspiracion')} className="text-xs font-bold text-[#432818] hover:text-[#C44E72] bg-white/70 px-4 py-2 rounded-full border border-[#F2E6DA] cursor-pointer">
                    Ver Galería →
                  </button>
                </div>
              </div>
            </div>

            {/* 2. Nosotros (Sobre Nosotros & Sofía - right after Hero as requested) */}
            <AboutSection sectionRef={aboutRef} />

            {/* 3. Testimonios */}
            <TestimonialsSection sectionRef={testimonialsRef} />

            {/* 4. Preguntas Frecuentes (FAQ se queda en el inicio como solicitado) */}
            <FaqSection sectionRef={faqRef} />

            {/* 5. CTA Final Emocional */}
            <CtaFinalSection onNavigate={handleNavigate}/>
          </div>)}

        {/* =========================================================================
            HOJITA 2: MENÚ & SABORES (Categorías + Menú + Sabores)
            "pon las categorias, menu y sabores en uno"
        ========================================================================== */}
        {activePage === 'menu-sabores' && dataLoadState !== 'ready' && (<div className="max-w-3xl mx-auto px-4 py-16 text-center" role={dataLoadState === 'error' ? 'alert' : 'status'}>
            <h2 className="font-fraunces text-2xl font-bold text-[#432818] mb-3">
              {dataLoadState === 'loading' ? 'Cargando catálogo...' : 'No se pudo cargar el catálogo'}
            </h2>
            {dataLoadState === 'error' && (<>
                <p className="text-sm text-[#8A645A] mb-4">{dataError}</p>
                <button type="button" onClick={refreshPublicData} className="bg-[#C44E72] text-white px-5 py-2.5 rounded-full text-sm font-bold">
                  Reintentar
                </button>
              </>)}
          </div>)}

        {activePage === 'menu-sabores' && dataLoadState === 'ready' && (<div key="page-menu-sabores" className="animate-fadeIn">
            {/* Categorías Destacadas */}
            <CategoriesSection categories={publicData.categories} onSelectCategory={handleSelectCategoryFromHome} onQuoteCategory={handleQuoteCategory}/>

            {/* Menú Completo de Autor */}
            <MenuSection sectionRef={menuRef} categories={publicData.categories} products={publicData.products} selectedCategory={selectedCategory} onCategoryChange={setSelectedCategory} onSelectProductForQuote={handleSelectProductForQuote}/>

            {/* Sabores de Bizcochos & Rellenos */}
            <FlavorsSection flavorBases={publicData.featuredBases} flavorFillings={publicData.flavorFillings} onPreselectFlavors={handlePreselectFlavors}/>

            {/* Bottom Page Transition Navigator */}
            <div className="py-12 bg-white border-t border-[#F2E6DA]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button type="button" onClick={() => handleNavigate('inicio')} className="inline-flex items-center gap-2 text-sm font-bold text-[#8A645A] hover:text-[#C44E72] cursor-pointer">
                  <ArrowLeft className="w-4 h-4"/>
                  <span>Volver a Inicio</span>
                </button>

                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => handleNavigate('inspiracion')} className="inline-flex items-center gap-2 bg-[#FBE8EC] hover:bg-[#F7D5D9] text-[#C44E72] px-6 py-3 rounded-full font-bold text-sm transition-colors cursor-pointer">
                    <span>Ver Galería de Inspiración</span>
                    <ArrowRight className="w-4 h-4"/>
                  </button>

                  <button type="button" onClick={() => handleNavigate('cotizar-disponibilidad')} className="inline-flex items-center gap-2 bg-[#C44E72] hover:bg-[#a63d5d] text-white px-6 py-3 rounded-full font-bold text-sm shadow-md transition-colors cursor-pointer">
                    <Sparkles className="w-4 h-4 text-[#F5C49D]"/>
                    <span>Cotizar mi pedido</span>
                  </button>
                </div>
              </div>
            </div>
          </div>)}

        {/* =========================================================================
            HOJITA 3: INSPIRACIÓN (Galería suelta)
            "inspiracion suelta"
        ========================================================================== */}
        {activePage === 'inspiracion' && (<div key="page-inspiracion" className="animate-fadeIn">
            {/* Galería / Portafolio tipo Pinterest */}
            <GallerySection onUseReferenceForQuote={handleUseReferenceForQuote}/>

            {/* Bottom Page Transition Navigator */}
            <div className="py-12 bg-white border-t border-[#F2E6DA]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button type="button" onClick={() => handleNavigate('menu-sabores')} className="inline-flex items-center gap-2 text-sm font-bold text-[#8A645A] hover:text-[#C44E72] cursor-pointer">
                  <ArrowLeft className="w-4 h-4"/>
                  <span>Volver a Menú & Sabores</span>
                </button>

                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => handleNavigate('como-pedir')} className="inline-flex items-center gap-2 bg-[#FBE8EC] hover:bg-[#F7D5D9] text-[#C44E72] px-6 py-3 rounded-full font-bold text-sm transition-colors cursor-pointer">
                    <span>Ver Cómo Pedir</span>
                    <ArrowRight className="w-4 h-4"/>
                  </button>

                  <button type="button" onClick={() => handleNavigate('cotizar-disponibilidad')} className="inline-flex items-center gap-2 bg-[#C44E72] hover:bg-[#a63d5d] text-white px-6 py-3 rounded-full font-bold text-sm shadow-md transition-colors cursor-pointer">
                    <Sparkles className="w-4 h-4 text-[#F5C49D]"/>
                    <span>Cotizar con un diseño</span>
                  </button>
                </div>
              </div>
            </div>
          </div>)}

        {/* =========================================================================
            HOJITA 4: CÓMO PEDIR (Proceso suelto)
            "como pedir suelta"
        ========================================================================== */}
        {activePage === 'como-pedir' && (<div key="page-como-pedir" className="animate-fadeIn">
            {/* 6 Pasos para Personalizar Tu Pedido & Cuidados */}
            <ProcessSection onNavigate={handleNavigate}/>

            {/* Bottom Page Transition Navigator */}
            <div className="py-12 bg-white border-t border-[#F2E6DA]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button type="button" onClick={() => handleNavigate('inspiracion')} className="inline-flex items-center gap-2 text-sm font-bold text-[#8A645A] hover:text-[#C44E72] cursor-pointer">
                  <ArrowLeft className="w-4 h-4"/>
                  <span>Volver a Inspiración</span>
                </button>

                <button type="button" onClick={() => handleNavigate('cotizar-disponibilidad')} className="inline-flex items-center gap-2 bg-[#C44E72] hover:bg-[#a63d5d] text-white px-8 py-3.5 rounded-full font-bold text-sm shadow-md transition-colors cursor-pointer">
                  <Sparkles className="w-4 h-4 text-[#F5C49D]"/>
                  <span>Ir a Cotizar & Ver Disponibilidad</span>
                  <ArrowRight className="w-4 h-4 text-[#F5C49D]"/>
                </button>
              </div>
            </div>
          </div>)}

        {/* =========================================================================
            HOJITA 5: COTIZAR & DISPONIBILIDAD (Disponibilidad + Cotizador en uno)
            "cotizar y disponibilidad en uno"
        ========================================================================== */}
        {activePage === 'cotizar-disponibilidad' && dataLoadState !== 'ready' && (<div className="max-w-3xl mx-auto px-4 py-16 text-center" role={dataLoadState === 'error' ? 'alert' : 'status'}>
            <h2 className="font-fraunces text-2xl font-bold text-[#432818] mb-3">
              {dataLoadState === 'loading' ? 'Cargando disponibilidad y catálogo...' : 'No se pudo cargar la cotización'}
            </h2>
            {dataLoadState === 'error' && (<>
                <p className="text-sm text-[#8A645A] mb-4">{dataError}</p>
                <button type="button" onClick={refreshPublicData} className="bg-[#C44E72] text-white px-5 py-2.5 rounded-full text-sm font-bold">
                  Reintentar
                </button>
              </>)}
          </div>)}

        {activePage === 'cotizar-disponibilidad' && dataLoadState === 'ready' && (<div key="page-cotizar-disponibilidad" className="animate-fadeIn">
            {/* Disponibilidad & Calendario en vivo (Semáforo de Cupos) */}
            <AvailabilitySection selectedDate={wizardDate} visibleMonth={calendarMonth} availabilityByDate={availabilityByDate} onVisibleMonthChange={setCalendarMonth} onSelectDate={handleSelectDate} onGoToQuote={() => scrollToAnchor('cotizador')}/>

            {/* Formulario Guiado / Cotizador Wizard */}
            <CotizadorWizard sectionRef={quoteRef} key={`${wizardProduct}-${wizardProductId}-${wizardBase}-${wizardFilling}-${wizardReference}`} categories={publicData.categories} products={publicData.products} featuredBases={publicData.featuredBases} flavorBases={publicData.flavorBases} flavorFillings={publicData.flavorFillings} availabilityByDate={availabilityByDate} initialProduct={wizardProduct} initialProductId={wizardProductId} initialBase={wizardBase} initialFilling={wizardFilling} initialReference={wizardReference} initialDate={wizardDate} visibleMonth={calendarMonth} onQuoteSubmit={handleQuoteSubmit} onVisibleMonthChange={setCalendarMonth} onDateChange={handleSelectDate}/>

            {/* Bottom Page Transition Navigator */}
            <div className="py-12 bg-white border-t border-[#F2E6DA]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button type="button" onClick={() => handleNavigate('menu-sabores')} className="inline-flex items-center gap-2 text-sm font-bold text-[#8A645A] hover:text-[#C44E72] cursor-pointer">
                  <ArrowLeft className="w-4 h-4"/>
                  <span>Volver al Menú & Sabores</span>
                </button>

                <button type="button" onClick={() => handleNavigate('inicio')} className="inline-flex items-center gap-2 bg-[#FFF8F2] hover:bg-[#FBE8EC] text-[#432818] border border-[#F2E6DA] px-6 py-3 rounded-full font-bold text-sm transition-colors cursor-pointer">
                  <Cake className="w-4 h-4 text-[#C44E72]"/>
                  <span>Volver a Inicio</span>
                </button>
              </div>
            </div>
          </div>)}

        {activePage === 'admin' && (<AdminPanel onExit={() => handleNavigate('inicio')} onDataChanged={refreshPublicData}/>)}
      </main>

      {/* Footer Premium with Page Navigation */}
      <Footer onNavigate={handleNavigate}/>

      {/* Floating WhatsApp Quick Action */}
      <FloatingWhatsApp onNavigate={handleNavigate}/>
    </div>);
}
