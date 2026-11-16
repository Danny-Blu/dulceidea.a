import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, x-supabase-api-version, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const allowedServings = new Set([
  "1 a 3 porciones (Bento)",
  "6 a 10 porciones",
  "15 a 20 porciones",
  "25 a 35 porciones",
  "40+ personas (2 Pisos)",
]);

const jsonResponse = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

type QuoteRequest = {
  productType?: string;
  productId?: string;
  occasion?: string;
  servings?: string;
  flavorBaseId?: string;
  flavorFillingId?: string;
  flavorFilling?: string;
  styleTheme?: string;
  colorPalette?: string;
  eventDate?: string;
  cakeMessage?: string;
  clientName?: string;
  clientPhone?: string;
  extraNotes?: string;
};

type TurnstileResult = {
  success: boolean;
  action?: string;
  hostname?: string;
};

const isTurnstileResult = (value: unknown): value is TurnstileResult =>
  value !== null &&
  typeof value === "object" &&
  "success" in value &&
  typeof value.success === "boolean";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse(405, { error: "Método no permitido." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY");
  const allowedHostnames = (Deno.env.get("TURNSTILE_ALLOWED_HOSTNAMES") ?? "")
    .split(",")
    .map((hostname) => hostname.trim().toLowerCase())
    .filter(Boolean);

  if (!supabaseUrl || !serviceRoleKey || !turnstileSecret || allowedHostnames.length === 0) {
    return jsonResponse(500, { error: "La verificación de solicitudes no está configurada." });
  }

  let body: { quote?: QuoteRequest; captchaToken?: string };
  try {
    body = await request.json();
  } catch {
    return jsonResponse(400, { error: "La solicitud no tiene un formato válido." });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonResponse(400, { error: "La solicitud no tiene un formato válido." });
  }

  const captchaToken = typeof body.captchaToken === "string" ? body.captchaToken.trim() : "";
  if (
    !body.quote ||
    typeof body.quote !== "object" ||
    Array.isArray(body.quote) ||
    !captchaToken ||
    captchaToken.length > 2048
  ) {
    return jsonResponse(400, { error: "Faltan datos de la cotización o la verificación anti-spam." });
  }
  if (!allowedServings.has(body.quote.servings ?? "")) {
    return jsonResponse(400, { error: "La opción de porciones no es válida." });
  }

  const verificationBody = new URLSearchParams({
    secret: turnstileSecret,
    response: captchaToken,
  });
  let verificationResponse: Response;
  try {
    verificationResponse = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: verificationBody,
    });
  } catch {
    return jsonResponse(502, { error: "No se pudo verificar el desafío anti-spam." });
  }

  if (!verificationResponse.ok) {
    return jsonResponse(502, { error: "El servicio de verificación anti-spam no está disponible." });
  }

  let verification: TurnstileResult;
  try {
    const parsed: unknown = await verificationResponse.json();
    if (!isTurnstileResult(parsed)) {
      return jsonResponse(502, { error: "La respuesta de verificación no es válida." });
    }
    verification = parsed;
  } catch {
    return jsonResponse(502, { error: "La respuesta de verificación no es válida." });
  }

  if (
    !verification.success ||
    verification.action !== "quote" ||
    !verification.hostname ||
    !allowedHostnames.includes(verification.hostname.toLowerCase())
  ) {
    return jsonResponse(400, { error: "La verificación anti-spam expiró o no es válida. Inténtalo nuevamente." });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const quote = body.quote;
  const { data, error } = await supabase.rpc("submit_quote", {
    p_product_type: quote.productType,
    p_product_id: quote.productId || null,
    p_occasion: quote.occasion,
    p_servings: quote.servings,
    p_flavor_base_id: quote.flavorBaseId,
    p_flavor_filling_id: quote.flavorFillingId || null,
    p_custom_filling: quote.flavorFillingId ? null : quote.flavorFilling,
    p_style_theme: quote.styleTheme,
    p_color_palette: quote.colorPalette,
    p_event_date: quote.eventDate,
    p_cake_message: quote.cakeMessage,
    p_client_name: quote.clientName,
    p_client_phone: quote.clientPhone,
    p_extra_notes: quote.extraNotes,
  });

  if (error) {
    return jsonResponse(400, { error: error.message });
  }
  if (!data?.id || data.status !== "pending") {
    return jsonResponse(502, { error: "Supabase no confirmó el registro de la solicitud." });
  }

  return jsonResponse(200, data);
});
