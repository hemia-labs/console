import type { OAuthApi, OAuthScope } from "@/features/oauth-scopes/types";
import type { CreateOAuthClientPayload } from "./types";
import { parseLines } from "./oauth-client-utils";

export type ClientUsage = "web" | "public" | "service";
export const clientUsages = [
  {
    value: "web",
    name: "Web con servidor",
    description: "Tu backend inicia la sesión y guarda el secreto.",
  },
  {
    value: "public",
    name: "Móvil o navegador",
    description:
      "Tu aplicación inicia la sesión con PKCE, sin guardar un secreto.",
  },
  {
    value: "service",
    name: "Servicio automático",
    description: "Tu servidor llama a otras APIs sin una persona conectada.",
  },
] as const;

export type ClientCreateState = {
  usage: ClientUsage;
  primaryAudience: string;
  name: string;
  clientId: string;
  description: string;
  redirectUris: string;
  apis: { audience: string; scopes: string[] }[];
  protocolScopes: string[];
  keepSession: boolean;
  requiresConsent: boolean;
  tokenExchange: boolean;
};

export function initialCreateState(
  usage: ClientUsage = "web",
): ClientCreateState {
  return {
    usage,
    primaryAudience: "",
    name: "",
    clientId: "",
    description: "",
    redirectUris: "",
    apis: [{ audience: "", scopes: [] }],
    protocolScopes: [],
    keepSession: false,
    requiresConsent: true,
    tokenExchange: false,
  };
}

export function suggestClientId(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120)
    .replace(/-$/, "");
}

export function validateCreateState(
  form: ClientCreateState,
  apis: OAuthApi[],
  scopes: OAuthScope[],
) {
  const errors: Record<string, string> = {};
  const login = form.usage !== "service";
  const protocolEnabled = (code: string) =>
    scopes.some((s) => s.code === code && s.kind === "protocol" && s.enabled);
  if (!form.name.trim() || form.name.trim().length > 200)
    errors.name = "Escribe un nombre de hasta 200 caracteres.";
  if (!/^[a-z0-9][a-z0-9_-]{0,119}$/.test(form.clientId.trim()))
    errors.clientId =
      "Usa hasta 120 letras minúsculas, números, guiones o guiones bajos; empieza con una letra o número.";
  if (form.description.trim().length > 2000)
    errors.description = "Usa hasta 2000 caracteres.";
  if (login) {
    const redirects = parseLines(form.redirectUris);
    if (!redirects.length)
      errors.redirectUris =
        "Agrega al menos una URL de retorno, por ejemplo http://localhost:3000/auth/callback.";
    for (const redirect of redirects) {
      try {
        const url = new URL(redirect);
        if (
          !["https:", "http:"].includes(url.protocol) ||
          url.hash ||
          url.username ||
          url.password ||
          (url.protocol === "http:" &&
            !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
        )
          throw Error();
      } catch {
        errors.redirectUris =
          "Usa URLs completas HTTPS, sin fragmentos ni credenciales. HTTP solo se permite en localhost.";
      }
    }
    if (!protocolEnabled("openid"))
      errors.protocolScopes =
        "Habilita el permiso openid en el catálogo para poder iniciar sesión.";
    if (form.protocolScopes.some((code) => !protocolEnabled(code)))
      errors.protocolScopes =
        "Revisa los datos de usuario seleccionados: alguno ya no está habilitado.";
    if (form.keepSession && !protocolEnabled("offline_access"))
      errors.keepSession =
        "Habilita offline_access en el catálogo para mantener la sesión.";
  }
  if (!form.apis.length || form.apis.length > 32)
    errors.apis = "Selecciona entre 1 y 32 servicios.";
  if (
    !form.apis.some(
      (api) => api.audience && api.audience === form.primaryAudience,
    )
  )
    errors.primaryAudience = "Elige el servicio principal.";
  const audiences = new Set<string>();
  const resources = new Set<string>();
  form.apis.forEach((selection, index) => {
    const api = apis.find(
      (a) => a.audience === selection.audience && a.enabled,
    );
    const key = `api-${index}`;
    if (!api) {
      errors[key] = "Selecciona un servicio disponible.";
      return;
    }
    if (audiences.has(api.audience))
      errors[key] = "Este servicio ya está seleccionado.";
    audiences.add(api.audience);
    if (!login || selection.audience !== form.primaryAudience) {
      if (!api.resource)
        errors[key] =
          "Configura la URL de esta API en el catálogo antes de autorizarla.";
      if (!selection.scopes.length)
        errors[key] = "Selecciona al menos un permiso para este servicio.";
    }
    if (
      selection.scopes.length > 100 ||
      selection.scopes.some(
        (code) =>
          !api.scopes.includes(code) ||
          !scopes.some((s) => s.code === code && s.kind === "api" && s.enabled),
      )
    )
      errors[key] =
        "Selecciona permisos habilitados para esta API (máximo 100).";
    const explicitDestination =
      !login || (form.apis.length > 1 && selection.scopes.length > 0);
    if (explicitDestination) {
      if (!api.resource)
        errors[key] =
          "Configura la URL de esta API en el catálogo antes de autorizarla.";
      else if (resources.has(api.resource))
        errors[key] =
          "Estas APIs comparten URL. Configura URLs distintas en el catálogo.";
      else resources.add(api.resource);
    }
  });
  return errors;
}

// The primary API belongs to the explicit policy too: client_credentials replaces,
// rather than extends, the top-level permissions when destinations are present.
export function buildCreatePayload(
  form: ClientCreateState,
  apis: OAuthApi[],
): CreateOAuthClientPayload {
  const login = form.usage !== "service";
  const primary = form.apis.find(
    (api) => api.audience === form.primaryAudience,
  );
  const destinations = form.apis
    .filter((selection) => !login || selection.scopes.length > 0)
    .map((selection) => ({
      audience: selection.audience,
      resource:
        apis.find((api) => api.audience === selection.audience)?.resource ?? "",
      scopes: [...new Set(selection.scopes)],
    }));
  return {
    name: form.name.trim(),
    clientId: form.clientId.trim(),
    description: form.description.trim(),
    type: form.usage === "public" ? "public" : "confidential",
    status: "active",
    audience: primary?.audience ?? "",
    grantTypes: login
      ? [
          "authorization_code",
          ...(form.keepSession ? ["refresh_token"] : []),
          ...(form.usage === "web" && form.tokenExchange
            ? ["urn:ietf:params:oauth:grant-type:token-exchange"]
            : []),
        ]
      : ["client_credentials"],
    responseTypes: login ? ["code"] : [],
    redirectUris: login ? [...new Set(parseLines(form.redirectUris))] : [],
    requiresConsent: login && form.requiresConsent,
    scopes: login
      ? [
          ...new Set([
            "openid",
            ...form.protocolScopes,
            ...(form.keepSession ? ["offline_access"] : []),
            ...(primary?.scopes ?? []),
          ]),
        ]
      : [],
    ...(!login || form.apis.length > 1
      ? { serviceDestinations: destinations }
      : {}),
  };
}
