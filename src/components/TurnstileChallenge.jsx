import { useEffect, useRef, useState } from 'react';

const TURNSTILE_SCRIPT_ID = 'cloudflare-turnstile-script';

export const TurnstileChallenge = ({ onToken, resetSignal }) => {
    const containerRef = useRef(null);
    const widgetIdRef = useRef(null);
    const onTokenRef = useRef(onToken);
    const [loadError, setLoadError] = useState('');
    const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;

    useEffect(() => {
        onTokenRef.current = onToken;
    }, [onToken]);

    useEffect(() => {
        if (!siteKey) return undefined;
        let active = true;

        const renderWidget = () => {
            if (!active || !containerRef.current || !window.turnstile || widgetIdRef.current !== null) return;
            widgetIdRef.current = window.turnstile.render(containerRef.current, {
                sitekey: siteKey,
                action: 'quote',
                appearance: 'interaction-only',
                callback: (token) => onTokenRef.current(token),
                'expired-callback': () => onTokenRef.current(''),
                'error-callback': () => {
                    onTokenRef.current('');
                    setLoadError('No se pudo completar la verificación anti-spam.');
                }
            });
        };

        let script = document.getElementById(TURNSTILE_SCRIPT_ID);
        if (window.turnstile) {
            renderWidget();
        } else if (script) {
            script.addEventListener('load', renderWidget);
        } else {
            script = document.createElement('script');
            script.id = TURNSTILE_SCRIPT_ID;
            script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
            script.async = true;
            script.defer = true;
            script.addEventListener('load', renderWidget);
            script.addEventListener('error', () => {
                if (active) setLoadError('No se pudo cargar la verificación anti-spam.');
            }, { once: true });
            document.head.appendChild(script);
        }

        return () => {
            active = false;
            if (script) script.removeEventListener('load', renderWidget);
            if (widgetIdRef.current !== null && window.turnstile) {
                window.turnstile.remove(widgetIdRef.current);
                widgetIdRef.current = null;
            }
        };
    }, [siteKey]);

    useEffect(() => {
        if (resetSignal > 0 && widgetIdRef.current !== null && window.turnstile) {
            window.turnstile.reset(widgetIdRef.current);
        }
    }, [resetSignal]);

    if (!siteKey) {
        return <p role="alert" className="text-xs font-semibold text-rose-700">La verificación anti-spam no está configurada en este entorno.</p>;
    }

    return (
      <div>
        <div ref={containerRef} aria-label="Verificación anti-spam"/>
        {loadError && <p role="alert" className="mt-2 text-xs font-semibold text-rose-700">{loadError}</p>}
      </div>
    );
};
