import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, LogOut, RefreshCw, Save } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../supabase';
import {
    deleteQuoteRequest,
    getAdminData,
    saveAvailability,
    saveCategory,
    saveFlavor,
    saveProduct,
    setAvailabilityActive,
    setCatalogItemActive,
    updateQuoteRequest
} from '../data/supabaseRepository';

const tabs = [
    { id: 'quotes', label: 'Solicitudes' },
    { id: 'availability', label: 'Disponibilidad' },
    { id: 'categories', label: 'Categorías' },
    { id: 'products', label: 'Productos' },
    { id: 'bases', label: 'Bizcochos' },
    { id: 'fillings', label: 'Rellenos' }
];

const panelClass = 'bg-white rounded-3xl border border-[#F2E6DA] p-5 sm:p-7';
const inputClass = 'w-full rounded-xl border border-[#F2E6DA] bg-[#FFF8F2] px-3 py-2.5 text-sm text-[#432818] focus:outline-none focus:ring-2 focus:ring-[#C44E72]/40';
const labelClass = 'block text-xs font-bold text-[#432818] mb-1.5';
const primaryButtonClass = 'inline-flex items-center justify-center gap-2 rounded-full bg-[#C44E72] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#AB3A5D] disabled:opacity-60';
const secondaryButtonClass = 'inline-flex items-center justify-center rounded-full border border-[#F2E6DA] bg-[#FFF8F2] px-4 py-2 text-xs font-bold text-[#432818] hover:bg-[#FBE8EC]';

const emptyCategory = () => ({
    id: '',
    title: '',
    subtitle: '',
    description: '',
    priceFrom: '',
    quoteBasePrice: '',
    servings: '',
    leadTime: '',
    image: '',
    tag: '',
    isActive: true
});

const emptyProduct = () => ({
    id: '',
    name: '',
    category: '',
    description: '',
    priceFrom: '',
    servings: '',
    leadTime: '',
    badge: '',
    image: '',
    ingredientsHighlight: '',
    isActive: true
});

const errorMessage = (error) => error?.message || 'Ocurrió un error inesperado.';

export const AdminPanel = ({ onExit, onDataChanged }) => {
    const [session, setSession] = useState(null);
    const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [activeTab, setActiveTab] = useState('quotes');
    const [data, setData] = useState(null);
    const [dataLoading, setDataLoading] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        if (!supabase || !isSupabaseConfigured) {
            return undefined;
        }

        let mounted = true;
        const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
            setSession(nextSession);
        });

        supabase.auth.getSession()
            .then(({ data: sessionData, error: sessionError }) => {
                if (!mounted) return;
                if (sessionError) setError(sessionError.message);
                setSession(sessionData.session);
                setAuthLoading(false);
            })
            .catch((sessionError) => {
                if (!mounted) return;
                setError(errorMessage(sessionError));
                setAuthLoading(false);
            });

        return () => {
            mounted = false;
            authListener.subscription.unsubscribe();
        };
    }, []);

    const isStaff = session?.user?.app_metadata?.role === 'staff';

    const reloadData = useCallback(async () => {
        setDataLoading(true);
        try {
            const result = await getAdminData();
            setData(result);
            return result;
        } finally {
            setDataLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isStaff) return undefined;
        let mounted = true;
        getAdminData()
            .then((result) => {
                if (!mounted) return;
                setData(result);
                setDataLoading(false);
            })
            .catch((loadError) => {
                if (!mounted) return;
                setError(errorMessage(loadError));
                setDataLoading(false);
            });
        return () => {
            mounted = false;
        };
    }, [isStaff]);

    const runAction = async (action, successMessage) => {
        setBusy(true);
        setError('');
        setNotice('');
        try {
            await action();
            await reloadData();
            await onDataChanged();
            setNotice(successMessage);
            return true;
        } catch (actionError) {
            setError(errorMessage(actionError));
            return false;
        } finally {
            setBusy(false);
        }
    };

    const handleSignIn = async (event) => {
        event.preventDefault();
        if (!supabase) {
            setError('Supabase no está configurado. Revisa las variables de entorno locales.');
            return;
        }
        setBusy(true);
        setError('');
        try {
            const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
            if (signInError) throw signInError;
            if (authData.user?.app_metadata?.role !== 'staff') {
                await supabase.auth.signOut();
                throw new Error('Esta cuenta no tiene permisos de personal autorizado.');
            }
            setPassword('');
        } catch (signInError) {
            setError(errorMessage(signInError));
        } finally {
            setBusy(false);
        }
    };

    const handleSignOut = async () => {
        if (!supabase) return;
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) setError(signOutError.message);
        else {
            setSession(null);
            setData(null);
            setError('');
            setNotice('');
        }
    };

    if (authLoading) {
        return <section className="max-w-3xl mx-auto px-4 py-20 text-center" role="status">Verificando acceso...</section>;
    }

    if (!isStaff) {
        return (<section className="max-w-xl mx-auto px-4 py-16">
          <div className={panelClass}>
            <button type="button" onClick={onExit} className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#8A645A] hover:text-[#C44E72]">
              <ArrowLeft className="w-4 h-4"/> Volver al sitio
            </button>
            <h1 className="font-fraunces text-3xl font-bold text-[#432818] mb-2">Administración</h1>
            <p className="text-sm text-[#8A645A] mb-6">
              Acceso exclusivo para cuentas de personal configuradas manualmente en Supabase Auth.
            </p>
            {!isSupabaseConfigured && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">Supabase no está configurado en este entorno.</p>}
            {session && <p role="alert" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">La cuenta autenticada no tiene el rol de personal autorizado.</p>}
            {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label htmlFor="admin-email" className={labelClass}>Correo</label>
                <input id="admin-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass}/>
              </div>
              <div>
                <label htmlFor="admin-password" className={labelClass}>Contraseña</label>
                <input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass}/>
              </div>
              <button type="submit" disabled={busy || !isSupabaseConfigured} className={primaryButtonClass}>
                {busy ? 'Ingresando...' : 'Ingresar'}
              </button>
            </form>
          </div>
        </section>);
    }

    return (<section className="min-h-[65vh] bg-[#FFF8F2] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-caveat text-xl font-bold text-[#C44E72]">Dulce Idea</p>
            <h1 className="font-fraunces text-3xl font-bold text-[#432818]">Administración</h1>
            <p className="mt-1 text-xs text-[#8A645A]">{session.user.email}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onExit} className={secondaryButtonClass}><ArrowLeft className="mr-1 h-4 w-4"/> Volver al sitio</button>
            <button type="button" onClick={() => reloadData().catch((loadError) => setError(errorMessage(loadError)))} disabled={dataLoading} className={secondaryButtonClass}><RefreshCw className={`mr-1 h-4 w-4 ${dataLoading ? 'animate-spin' : ''}`}/> Actualizar</button>
            <button type="button" onClick={handleSignOut} className={secondaryButtonClass}><LogOut className="mr-1 h-4 w-4"/> Cerrar sesión</button>
          </div>
        </div>

        {error && <p role="alert" className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
        {notice && <p role="status" className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}

        <div className="mb-5 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Secciones de administración">
          {tabs.map((tab) => (<button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold ${activeTab === tab.id ? 'bg-[#C44E72] text-white' : 'border border-[#F2E6DA] bg-white text-[#8A645A]'}`}>
              {tab.label}
            </button>))}
        </div>

        {!data && !error ? <p role="status" className={panelClass}>Cargando datos...</p> : null}
        {data && activeTab === 'quotes' && (<QuotesManager requests={data.quoteRequests} busy={busy} onUpdate={(id, changes) => runAction(() => updateQuoteRequest(id, changes), 'Solicitud actualizada.')} onDelete={(id) => runAction(() => deleteQuoteRequest(id), 'Solicitud eliminada.')}/>)}
        {data && activeTab === 'availability' && (<AvailabilityManager items={data.availability} busy={busy} onSave={(item) => runAction(() => saveAvailability(item), 'Disponibilidad guardada.')} onDelete={(id, date) => runAction(() => setAvailabilityActive(id, date), 'Fecha eliminada.')}/>)}
        {data && activeTab === 'categories' && (<CategoriesManager items={data.categories} busy={busy} onSave={(item) => runAction(() => saveCategory(item), 'Categoría guardada.')} onToggle={(id, active) => runAction(() => setCatalogItemActive('categories', id, active), 'Estado de categoría actualizado.')}/>)}
        {data && activeTab === 'products' && (<ProductsManager categories={data.categories} items={data.products} bases={data.flavorBases} busy={busy} onSave={(item) => runAction(() => saveProduct(item), 'Producto y sabores guardados.')} onToggle={(id, active) => runAction(() => setCatalogItemActive('products', id, active), 'Estado de producto actualizado.')}/>)}
        {data && activeTab === 'bases' && (<FlavorsManager type="base" title="Sabores de bizcocho" items={data.flavorBases} busy={busy} onSave={(item) => runAction(() => saveFlavor(item, 'base'), 'Sabor guardado.')} onToggle={(id, active) => runAction(() => setCatalogItemActive('flavor_bases', id, active), 'Estado del sabor actualizado.')}/>)}
        {data && activeTab === 'fillings' && (<FlavorsManager type="filling" title="Rellenos" items={data.flavorFillings} busy={busy} onSave={(item) => runAction(() => saveFlavor(item, 'filling'), 'Relleno guardado.')} onToggle={(id, active) => runAction(() => setCatalogItemActive('flavor_fillings', id, active), 'Estado del relleno actualizado.')}/>)}
      </div>
    </section>);
};

const CategoriesManager = ({ items, busy, onSave, onToggle }) => {
    const [form, setForm] = useState(emptyCategory);
    const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
    const submit = async (event) => {
        event.preventDefault();
        if (await onSave(form)) setForm(emptyCategory());
    };
    const edit = (item) => setForm({ ...item });

    return (<div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
      <div className={panelClass}>
        <h2 className="mb-4 font-fraunces text-xl font-bold text-[#432818]">Categorías</h2>
        <div className="space-y-3">
          {items.map((item) => (<article key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F2E6DA] pb-3">
              <div>
                <p className="text-sm font-bold text-[#432818]">{item.title}</p>
                <p className="text-xs text-[#8A645A]">{item.id} · Desde {item.priceFrom} Bs. · {item.isActive ? 'Activa' : 'Inactiva'}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => edit(item)} className={secondaryButtonClass}>Editar</button>
                <button type="button" disabled={busy} onClick={() => onToggle(item.id, !item.isActive)} className={secondaryButtonClass}>{item.isActive ? 'Desactivar' : 'Activar'}</button>
              </div>
            </article>))}
        </div>
      </div>
      <form onSubmit={submit} className={`${panelClass} space-y-3`}>
        <h2 className="font-fraunces text-xl font-bold text-[#432818]">{form.id ? 'Editar categoría' : 'Nueva categoría'}</h2>
        <Field label="ID único" value={form.id} onChange={set('id')} required pattern="([a-z0-9]|-)+" disabled={Boolean(items.find((item) => item.id === form.id))}/>
        <Field label="Título" value={form.title} onChange={set('title')} required/>
        <Field label="Subtítulo" value={form.subtitle} onChange={set('subtitle')} required/>
        <Field label="Descripción" value={form.description} onChange={set('description')} required/>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Precio público desde" type="number" min="0" step="0.01" value={form.priceFrom} onChange={set('priceFrom')} required/>
          <Field label="Base de cotización (interna)" type="number" min="0" step="0.01" value={form.quoteBasePrice} onChange={set('quoteBasePrice')} required/>
        </div>
        <Field label="Porciones" value={form.servings} onChange={set('servings')} required/>
        <Field label="Anticipación" value={form.leadTime} onChange={set('leadTime')} required/>
        <Field label="URL de imagen" type="url" value={form.image} onChange={set('image')} required/>
        <Field label="Etiqueta" value={form.tag} onChange={set('tag')} required/>
        <label className="flex items-center gap-2 text-xs font-semibold text-[#432818]"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))}/> Activa en el catálogo</label>
        <button type="submit" disabled={busy} className={primaryButtonClass}><Save className="h-4 w-4"/> Guardar categoría</button>
        {form.id && <button type="button" onClick={() => setForm(emptyCategory())} className={`${secondaryButtonClass} ml-2`}>Limpiar</button>}
      </form>
    </div>);
};

const ProductsManager = ({ categories, items, bases, busy, onSave, onToggle }) => {
    const [form, setForm] = useState(emptyProduct);
    const [flavorBaseIds, setFlavorBaseIds] = useState([]);
    const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
    const submit = async (event) => {
        event.preventDefault();
        if (await onSave({ ...form, flavorBaseIds })) {
            setForm(emptyProduct());
            setFlavorBaseIds([]);
        }
    };
    const edit = (item) => {
        setForm({ ...item });
        setFlavorBaseIds(item.flavorsAvailable.map((flavor) => flavor.id));
    };

    return (<div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
      <div className={panelClass}>
        <h2 className="mb-4 font-fraunces text-xl font-bold text-[#432818]">Productos</h2>
        <div className="space-y-3">
          {items.map((item) => (<article key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F2E6DA] pb-3">
              <div>
                <p className="text-sm font-bold text-[#432818]">{item.name}</p>
                <p className="text-xs text-[#8A645A]">{item.category} · Desde {item.priceFrom} Bs. · {item.isActive ? 'Activo' : 'Inactivo'}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => edit(item)} className={secondaryButtonClass}>Editar</button>
                <button type="button" disabled={busy} onClick={() => onToggle(item.id, !item.isActive)} className={secondaryButtonClass}>{item.isActive ? 'Desactivar' : 'Activar'}</button>
              </div>
            </article>))}
        </div>
      </div>
      <form onSubmit={submit} className={`${panelClass} space-y-3`}>
        <h2 className="font-fraunces text-xl font-bold text-[#432818]">{form.id ? 'Editar producto' : 'Nuevo producto'}</h2>
        <Field label="ID único" value={form.id} onChange={set('id')} required pattern="([a-z0-9]|-)+" disabled={Boolean(items.find((item) => item.id === form.id))}/>
        <Field label="Nombre" value={form.name} onChange={set('name')} required/>
        <div>
          <label htmlFor="admin-product-category" className={labelClass}>Categoría</label>
          <select id="admin-product-category" value={form.category} onChange={set('category')} required className={inputClass}>
            <option value="">Seleccionar</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.title} {category.isActive ? '' : '(inactiva)'}</option>)}
          </select>
        </div>
        <Field label="Descripción" value={form.description} onChange={set('description')} required/>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Precio desde" type="number" min="0" step="0.01" value={form.priceFrom} onChange={set('priceFrom')} required/>
          <Field label="Porciones" value={form.servings} onChange={set('servings')} required/>
        </div>
        <Field label="Anticipación" value={form.leadTime} onChange={set('leadTime')} required/>
        <Field label="Insignia (opcional)" value={form.badge} onChange={set('badge')}/>
        <Field label="URL de imagen" type="url" value={form.image} onChange={set('image')} required/>
        <Field label="Detalle artesanal" value={form.ingredientsHighlight} onChange={set('ingredientsHighlight')} required/>
        <fieldset className="space-y-2">
          <legend className={labelClass}>Bizcochos disponibles</legend>
          <div className="grid max-h-36 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-[#F2E6DA] p-3 sm:grid-cols-2">
            {bases.filter((base) => base.isActive).map((base) => (<label key={base.id} className="flex items-center gap-2 text-xs text-[#432818]">
                <input type="checkbox" checked={flavorBaseIds.includes(base.id)} onChange={(event) => setFlavorBaseIds((current) => event.target.checked ? [...current, base.id] : current.filter((id) => id !== base.id))}/>
                {base.name}
              </label>))}
          </div>
        </fieldset>
        <label className="flex items-center gap-2 text-xs font-semibold text-[#432818]"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))}/> Activo en el catálogo</label>
        <button type="submit" disabled={busy} className={primaryButtonClass}><Save className="h-4 w-4"/> Guardar producto</button>
        {form.id && <button type="button" onClick={() => { setForm(emptyProduct()); setFlavorBaseIds([]); }} className={`${secondaryButtonClass} ml-2`}>Limpiar</button>}
      </form>
    </div>);
};

const FlavorsManager = ({ type, title, items, busy, onSave, onToggle }) => {
    const empty = () => ({ id: '', name: '', description: '', tag: '', colorHex: '#8A645A', isFeatured: false, isActive: true });
    const [form, setForm] = useState(empty);
    const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
    const submit = async (event) => {
        event.preventDefault();
        if (await onSave(form)) setForm(empty());
    };
    const edit = (item) => setForm({ ...item, colorHex: item.colorHex ?? '#8A645A', isFeatured: item.isFeatured ?? false });

    return (<div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
      <div className={panelClass}>
        <h2 className="mb-4 font-fraunces text-xl font-bold text-[#432818]">{title}</h2>
        <div className="space-y-3">
          {items.map((item) => (<article key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F2E6DA] pb-3">
              <div>
                <p className="text-sm font-bold text-[#432818]">{item.name}</p>
                <p className="text-xs text-[#8A645A]">{item.id} · {item.isActive ? 'Activo' : 'Inactivo'}{item.isFeatured ? ' · Destacado' : ''}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => edit(item)} className={secondaryButtonClass}>Editar</button>
                <button type="button" disabled={busy} onClick={() => onToggle(item.id, !item.isActive)} className={secondaryButtonClass}>{item.isActive ? 'Desactivar' : 'Activar'}</button>
              </div>
            </article>))}
        </div>
      </div>
      <form onSubmit={submit} className={`${panelClass} space-y-3`}>
        <h2 className="font-fraunces text-xl font-bold text-[#432818]">{form.id ? `Editar ${type === 'base' ? 'bizcocho' : 'relleno'}` : `Nuevo ${type === 'base' ? 'bizcocho' : 'relleno'}`}</h2>
        <Field label="ID único" value={form.id} onChange={set('id')} required pattern="([a-z0-9]|-)+" disabled={Boolean(items.find((item) => item.id === form.id))}/>
        <Field label="Nombre" value={form.name} onChange={set('name')} required/>
        <Field label="Descripción" value={form.description} onChange={set('description')} required/>
        <Field label="Etiqueta" value={form.tag} onChange={set('tag')} required/>
        {type === 'base' && (<>
            <Field label="Color hexadecimal" value={form.colorHex} onChange={set('colorHex')} required pattern="#[0-9A-Fa-f]{6}"/>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#432818]"><input type="checkbox" checked={form.isFeatured} onChange={(event) => setForm((current) => ({ ...current, isFeatured: event.target.checked }))}/> Mostrar en explorador de sabores</label>
          </>)}
        <label className="flex items-center gap-2 text-xs font-semibold text-[#432818]"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))}/> Activo</label>
        <button type="submit" disabled={busy} className={primaryButtonClass}><Save className="h-4 w-4"/> Guardar</button>
        {form.id && <button type="button" onClick={() => setForm(empty())} className={`${secondaryButtonClass} ml-2`}>Limpiar</button>}
      </form>
    </div>);
};

const AvailabilityManager = ({ items, busy, onSave, onDelete }) => {
    const [availableDate, setAvailableDate] = useState('');
    const [capacity, setCapacity] = useState(8);
    const [status, setStatus] = useState('unconfirmed');
    const submit = async (event) => {
        event.preventDefault();
        if (await onSave({ availableDate, capacity, status })) {
            setAvailableDate('');
            setCapacity(8);
            setStatus('unconfirmed');
        }
    };

    return (<div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
      <div className={panelClass}>
        <h2 className="mb-4 font-fraunces text-xl font-bold text-[#432818]">Fechas publicadas</h2>
        <div className="space-y-3">
          {items.length === 0 && <p className="text-sm text-[#8A645A]">Todavía no hay fechas publicadas.</p>}
          {items.map((item) => (<article key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F2E6DA] pb-3">
              <div>
                <p className="text-sm font-bold text-[#432818]">{item.availableDate} · {item.status}</p>
                <p className="text-xs text-[#8A645A]">{item.capacity - item.reservedCount} de {item.capacity} cupos libres; {item.reservedCount} confirmados</p>
              </div>
              <button type="button" disabled={busy} onClick={() => onDelete(item.id, item.availableDate)} className={secondaryButtonClass}>Eliminar fecha</button>
            </article>))}
        </div>
      </div>
      <form onSubmit={submit} className={`${panelClass} space-y-3`}>
        <h2 className="font-fraunces text-xl font-bold text-[#432818]">Publicar disponibilidad</h2>
        <div>
          <label htmlFor="admin-availability-date" className={labelClass}>Fecha</label>
          <input id="admin-availability-date" type="date" min={todayIsoForInput()} required value={availableDate} onChange={(event) => setAvailableDate(event.target.value)} className={inputClass}/>
        </div>
        <div>
          <label htmlFor="admin-availability-capacity" className={labelClass}>Capacidad total</label>
          <input id="admin-availability-capacity" type="number" min="1" step="1" required value={capacity} onChange={(event) => setCapacity(event.target.value)} className={inputClass}/>
        </div>
        <div>
          <label htmlFor="admin-availability-status" className={labelClass}>Estado inicial</label>
          <select id="admin-availability-status" value={status} onChange={(event) => setStatus(event.target.value)} className={inputClass}>
            <option value="unconfirmed">A confirmar</option>
            <option value="available">Publicada</option>
          </select>
        </div>
        <p className="text-xs text-[#8A645A]">El semáforo se calcula con los cupos restantes. Las solicitudes no descuentan; solo los pedidos confirmados.</p>
        <button type="submit" disabled={busy || !availableDate} className={primaryButtonClass}><Save className="h-4 w-4"/> Guardar fecha</button>
      </form>
    </div>);
};

const QuotesManager = ({ requests, busy, onUpdate, onDelete }) => {
    const [editing, setEditing] = useState(null);
    const startEdit = (request) => setEditing({
        id: request.id,
        status: request.status,
        client_name: request.client_name,
        client_phone: request.client_phone ?? '',
        event_date: request.event_date,
        extra_notes: request.extra_notes ?? ''
    });
    const submit = async (event) => {
        event.preventDefault();
        if (await onUpdate(editing.id, {
            status: editing.status,
            client_name: editing.client_name.trim(),
            client_phone: editing.client_phone.trim() || null,
            event_date: editing.event_date,
            extra_notes: editing.extra_notes.trim() || null
        })) setEditing(null);
    };

    return (<div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
      <div className={panelClass}>
        <h2 className="mb-4 font-fraunces text-xl font-bold text-[#432818]">Solicitudes privadas</h2>
        <div className="space-y-3">
          {requests.length === 0 && <p className="text-sm text-[#8A645A]">No hay solicitudes registradas.</p>}
          {requests.map((request) => (<article key={request.id} className="border-b border-[#F2E6DA] pb-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#432818]">{request.client_name} · {request.status}</p>
                  <p className="text-xs text-[#8A645A]">{request.event_date} · {request.product_type} · {request.servings}</p>
                  <p className="text-xs text-[#8A645A]">{request.flavor_base} con {request.flavor_filling}</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => startEdit(request)} className={secondaryButtonClass}>Editar</button>
                  <button type="button" disabled={busy} onClick={() => onDelete(request.id)} className={secondaryButtonClass}>Eliminar</button>
                </div>
              </div>
            </article>))}
        </div>
      </div>
      <div className={panelClass}>
        <h2 className="mb-4 font-fraunces text-xl font-bold text-[#432818]">{editing ? 'Editar solicitud' : 'Flujo de solicitudes'}</h2>
        {editing ? (<form onSubmit={submit} className="space-y-3">
            <Field label="Nombre del cliente" value={editing.client_name} onChange={(event) => setEditing((current) => ({ ...current, client_name: event.target.value }))} required/>
            <Field label="Teléfono" value={editing.client_phone} onChange={(event) => setEditing((current) => ({ ...current, client_phone: event.target.value }))}/>
            <Field label="Fecha del evento" type="date" value={editing.event_date} onChange={(event) => setEditing((current) => ({ ...current, event_date: event.target.value }))} required/>
            <div>
              <label htmlFor="admin-quote-status" className={labelClass}>Estado</label>
              <select id="admin-quote-status" value={editing.status} onChange={(event) => setEditing((current) => ({ ...current, status: event.target.value }))} className={inputClass}>
                <option value="pending">Pendiente</option>
                <option value="confirmed">Confirmada</option>
                <option value="cancelled">Cancelada</option>
              </select>
            </div>
            <div>
              <label htmlFor="admin-quote-notes" className={labelClass}>Notas</label>
              <textarea id="admin-quote-notes" rows={4} value={editing.extra_notes} onChange={(event) => setEditing((current) => ({ ...current, extra_notes: event.target.value }))} className={inputClass}/>
            </div>
            <button type="submit" disabled={busy} className={primaryButtonClass}><Save className="h-4 w-4"/> Guardar cambios</button>
            <button type="button" onClick={() => setEditing(null)} className={`${secondaryButtonClass} ml-2`}>Cancelar</button>
          </form>) : <p className="text-sm leading-relaxed text-[#8A645A]">Las solicitudes públicas quedan pendientes y no reservan cupos. Al confirmar una, el sistema valida la fecha y descuenta un cupo en una transacción. Cancelar una confirmada devuelve ese cupo.</p>}
      </div>
    </div>);
};

const Field = ({ label, id, type = 'text', ...props }) => {
    const fieldId = id ?? `admin-field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    return (<div>
      <label htmlFor={fieldId} className={labelClass}>{label}</label>
      <input id={fieldId} type={type} className={inputClass} {...props}/>
    </div>);
};

const todayIsoForInput = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};
