"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/zuno/button";
import { Input } from "@/components/zuno/input";
import { Label } from "@/components/zuno/label";
import { Card, CardFooter } from "@/components/zuno/card";
import { Textarea } from "@/components/ui/textarea";
import { ScopePicker } from "@/features/oauth-scopes/scope-picker";
import type { OAuthApi, OAuthScope } from "@/features/oauth-scopes/types";
import type { CreateOAuthClientPayload } from "./types";
import {
  buildCreatePayload,
  clientUsages,
  initialCreateState,
  suggestClientId,
  validateCreateState,
  type ClientUsage,
} from "./oauth-client-create-model";

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="font-semibold">
        {label}
      </Label>
      {children}
      {hint && (
        <p id={`${id}-help`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function OAuthClientCreateForm({
  cancelHref,
  onSubmit,
  pending,
  error,
  errorStatus,
  scopeCatalog,
  apiCatalog,
}: {
  cancelHref: string;
  onSubmit: (payload: CreateOAuthClientPayload) => Promise<void>;
  pending?: boolean;
  error?: string | null;
  errorStatus?: number | null;
  scopeCatalog: OAuthScope[];
  apiCatalog: OAuthApi[];
}) {
  const [form, setForm] = useState(initialCreateState);
  const [customId, setCustomId] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submitting = useRef(false);
  const clientIdInput = useRef<HTMLInputElement>(null);
  const login = form.usage !== "service";
  const conflict =
    errorStatus === 409
      ? "Este ID ya existe. Elige otro identificador."
      : undefined;
  useEffect(() => {
    if (conflict) clientIdInput.current?.focus();
  }, [conflict]);
  const invalid = (id: string) => ({
    "aria-invalid": Boolean(errors[id] || (id === "clientId" && conflict)),
    "aria-describedby":
      [
        ["clientId", "redirectUris", "keepSession", "protocolScopes"].includes(
          id,
        )
          ? `${id}-help`
          : "",
        errors[id] || (id === "clientId" && conflict) ? `${id}-error` : "",
      ]
        .filter(Boolean)
        .join(" ") || undefined,
  });
  const enabledApis = apiCatalog.filter((api) => api.enabled);

  function changeApi(index: number, audience: string) {
    setForm((current) => ({
      ...current,
      primaryAudience:
        !current.primaryAudience ||
        current.primaryAudience === current.apis[index].audience
          ? audience
          : current.primaryAudience,
      apis: current.apis.map((api, i) =>
        i === index ? { audience, scopes: [] } : api,
      ),
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || submitting.current) return;
    const nextErrors = validateCreateState(form, apiCatalog, scopeCatalog);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      const element = event.currentTarget;
      requestAnimationFrame(() =>
        element.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    submitting.current = true;
    try {
      await onSubmit(buildCreatePayload(form, apiCatalog));
    } finally {
      submitting.current = false;
    }
  }

  return (
    <Card className="overflow-hidden rounded-lg shadow-sm">
      <form noValidate onSubmit={submit} aria-busy={pending || undefined}>
        <fieldset disabled={pending} className="min-w-0 divide-y divide-border">
          <section
            className="space-y-4 p-5"
            aria-labelledby="client-usage-heading"
          >
            <h2 id="client-usage-heading" className="text-base font-semibold">
              ¿Cómo se conectará tu aplicación?
            </h2>
            <div
              className="grid gap-3 md:grid-cols-3"
              role="radiogroup"
              aria-labelledby="client-usage-heading"
            >
              {clientUsages.map((usage) => (
                <label
                  key={usage.value}
                  className={`flex min-h-10 cursor-pointer items-start gap-3 rounded-md border p-4 ${form.usage === usage.value ? "border-primary bg-secondary" : "border-border"}`}
                >
                  <input
                    type="radio"
                    name="client-usage"
                    value={usage.value}
                    checked={form.usage === usage.value}
                    className="mt-1 size-4 shrink-0 accent-primary"
                    onChange={() => {
                      setForm((current) => ({
                        ...current,
                        usage: usage.value as ClientUsage,
                      }));
                      setErrors({});
                    }}
                  />
                  <span className="text-sm">
                    <span className="block font-semibold">{usage.name}</span>
                    <span className="mt-1 block text-muted-foreground">
                      {usage.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section
            className="space-y-5 p-5"
            aria-labelledby="client-info-heading"
          >
            <h2 id="client-info-heading" className="text-base font-semibold">
              Datos de la aplicación
            </h2>
            <div className="grid items-start gap-5 sm:grid-cols-2">
              <Field
                id="name"
                label="Nombre de la aplicación *"
                error={errors.name}
              >
                <Input
                  id="name"
                  className="h-10"
                  maxLength={200}
                  required
                  placeholder="Ej. Portal de clientes"
                  value={form.name}
                  {...invalid("name")}
                  onChange={(event) => {
                    const name = event.target.value;
                    setForm((current) => ({
                      ...current,
                      name,
                      clientId: customId
                        ? current.clientId
                        : suggestClientId(name),
                    }));
                  }}
                />
              </Field>
              <Field
                id="clientId"
                label="ID del cliente *"
                hint="Se sugiere a partir del nombre. Puedes editarlo; tu aplicación lo usará para conectarse."
                error={errors.clientId || conflict}
              >
                <Input
                  id="clientId"
                  ref={clientIdInput}
                  className="h-10 font-mono"
                  maxLength={120}
                  required
                  value={form.clientId}
                  {...invalid("clientId")}
                  onChange={(event) => {
                    setCustomId(true);
                    setForm((current) => ({
                      ...current,
                      clientId: event.target.value,
                    }));
                  }}
                />
              </Field>
            </div>
            <Field
              id="description"
              label="¿Para qué se utilizará? (opcional)"
              error={errors.description}
            >
              <Textarea
                id="description"
                rows={2}
                maxLength={2000}
                placeholder="Ej. Permite a nuestros clientes consultar sus facturas."
                value={form.description}
                {...invalid("description")}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
              />
            </Field>
            {login && (
              <Field
                id="redirectUris"
                label="URLs de retorno *"
                hint="Una URL por línea. Es la ruta de tu aplicación que recibe al usuario después de iniciar sesión. Debe coincidir exactamente; HTTP solo en localhost."
                error={errors.redirectUris}
              >
                <Textarea
                  id="redirectUris"
                  rows={2}
                  className="font-mono"
                  placeholder="https://mi-app.com/auth/callback"
                  value={form.redirectUris}
                  {...invalid("redirectUris")}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      redirectUris: event.target.value,
                    }))
                  }
                />
              </Field>
            )}
          </section>

          <section
            className="space-y-5 p-5"
            aria-labelledby="client-apis-heading"
          >
            <div>
              <h2 id="client-apis-heading" className="text-base font-semibold">
                ¿A qué servicios podrá acceder?
              </h2>
            </div>
            {!enabledApis.length && (
              <p role="alert" className="text-sm text-destructive">
                No hay servicios disponibles. Habilita una API en el catálogo
                para continuar.
              </p>
            )}
            {errors.primaryAudience && (
              <p role="alert" className="text-sm text-destructive">
                {errors.primaryAudience}
              </p>
            )}
            {errors.apis && (
              <p role="alert" className="text-sm text-destructive">
                {errors.apis}
              </p>
            )}
            {form.apis.map((selection, index) => {
              const api = enabledApis.find(
                (item) => item.audience === selection.audience,
              );
              const id = `api-${index}`;
              const scopes = scopeCatalog
                .filter(
                  (scope) =>
                    scope.kind === "api" && api?.scopes.includes(scope.code),
                )
                .map((scope) => ({
                  ...scope,
                  audience: selection.audience,
                  resource: api?.resource ?? null,
                }));
              return (
                <div
                  key={index}
                  className="space-y-3 border-b border-border pb-5 last:border-b-0 last:pb-0"
                >
                  {selection.audience && (
                    <div className="flex items-center gap-2">
                      {selection.audience === form.primaryAudience ? (
                        <span className="rounded bg-secondary px-2 py-1 text-xs font-medium text-primary">
                          Principal
                        </span>
                      ) : (
                        <Button
                          className="h-10"
                          type="button"
                          variant="ghost"
                          onClick={() =>
                            setForm((current) => ({
                              ...current,
                              primaryAudience: selection.audience,
                            }))
                          }
                        >
                          Usar como principal
                        </Button>
                      )}
                    </div>
                  )}
                  <div className="flex items-end gap-3">
                    <div className="min-w-0 flex-1">
                      <Field
                        id={id}
                        label={
                          selection.audience &&
                          selection.audience === form.primaryAudience
                            ? "Servicio principal *"
                            : `Servicio ${index + 1} *`
                        }
                        error={errors[id]}
                      >
                        <select
                          id={id}
                          className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                          value={selection.audience}
                          {...invalid(id)}
                          onChange={(event) =>
                            changeApi(index, event.target.value)
                          }
                        >
                          <option value="">Selecciona un servicio</option>
                          {enabledApis
                            .filter(
                              (item) =>
                                item.audience === selection.audience ||
                                !form.apis.some(
                                  (selected) =>
                                    selected.audience === item.audience,
                                ),
                            )
                            .map((item) => (
                              <option key={item.id} value={item.audience}>
                                {item.name}
                              </option>
                            ))}
                        </select>
                      </Field>
                    </div>
                    {form.apis.length > 1 && (
                      <Button
                        className="h-10 shrink-0"
                        disabled={selection.audience === form.primaryAudience}
                        title={
                          selection.audience === form.primaryAudience
                            ? "Elige otro servicio principal antes de quitar este."
                            : undefined
                        }
                        type="button"
                        variant="outline"
                        aria-label={`Quitar ${api?.name ?? `servicio ${index + 1}`}`}
                        onClick={() => {
                          setForm((current) => ({
                            ...current,
                            apis: current.apis.filter((_, i) => i !== index),
                          }));
                          setErrors({});
                        }}
                      >
                        Quitar
                      </Button>
                    )}
                  </div>
                  {api && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium">
                        ¿Qué podrá hacer en {api.name}?
                        {!login || selection.audience !== form.primaryAudience
                          ? " *"
                          : " (opcional)"}
                      </p>
                      <ScopePicker
                        key={selection.audience}
                        id={`permissions-${index}`}
                        scopes={scopes}
                        value={selection.scopes.map((code) => ({
                          code,
                          audience: selection.audience,
                        }))}
                        onChange={(refs) =>
                          setForm((current) => ({
                            ...current,
                            apis: current.apis.map((item, i) =>
                              i === index
                                ? {
                                    ...item,
                                    scopes: refs.map((ref) => ref.code),
                                  }
                                : item,
                            ),
                          }))
                        }
                        disabled={pending}
                      />
                    </div>
                  )}
                </div>
              );
            })}
            <Button
              type="button"
              variant="outline"
              className="h-10"
              disabled={
                pending ||
                form.apis.length >= 32 ||
                form.apis.length >= enabledApis.length
              }
              onClick={() =>
                setForm((current) => ({
                  ...current,
                  apis: [...current.apis, { audience: "", scopes: [] }],
                }))
              }
            >
              Agregar servicio
            </Button>
          </section>

          {login && (
            <section
              className="space-y-4 p-5"
              aria-labelledby="client-session-heading"
            >
              <div>
                <h2
                  id="client-session-heading"
                  className="text-base font-semibold"
                >
                  Inicio de sesión
                </h2>
                <p
                  id="protocolScopes-help"
                  className="mt-1 text-sm text-muted-foreground"
                >
                  Incluye identificación del usuario (openid). Selecciona los
                  datos adicionales que necesita tu aplicación.
                </p>
              </div>
              <div tabIndex={-1} {...invalid("protocolScopes")}>
                {errors.protocolScopes && (
                  <p
                    id="protocolScopes-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {errors.protocolScopes}
                  </p>
                )}
                <ScopePicker
                  descriptiveProtocolLabels
                  id="protocolScopes"
                  scopes={scopeCatalog
                    .filter(
                      (scope) =>
                        scope.kind === "protocol" &&
                        !["openid", "offline_access"].includes(scope.code),
                    )
                    .map((scope) => ({
                      ...scope,
                      audience: form.primaryAudience,
                      resource: null,
                    }))}
                  value={form.protocolScopes.map((code) => ({
                    code,
                    audience: form.primaryAudience,
                  }))}
                  onChange={(refs) =>
                    setForm((current) => ({
                      ...current,
                      protocolScopes: refs.map((ref) => ref.code),
                    }))
                  }
                  disabled={pending}
                />
              </div>
              <Field
                id="keepSession"
                label="Mantener la sesión"
                hint="Permite renovar la sesión sin pedir al usuario que vuelva a iniciar sesión (offline_access)."
                error={errors.keepSession}
              >
                <label className="flex min-h-10 items-center gap-3 text-sm">
                  <input
                    id="keepSession"
                    type="checkbox"
                    checked={form.keepSession}
                    {...invalid("keepSession")}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        keepSession: event.target.checked,
                      }))
                    }
                  />
                  Permitir renovación de sesión
                </label>
              </Field>
              <label className="flex min-h-10 items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={form.requiresConsent}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      requiresConsent: event.target.checked,
                    }))
                  }
                />
                <span>
                  <span className="block font-medium">
                    Pedir al usuario que apruebe los permisos
                  </span>
                  <span className="block text-muted-foreground">
                    Recomendado para aplicaciones de terceros.
                  </span>
                </span>
              </label>
            </section>
          )}

          <details className="p-5">
            <summary className="flex min-h-10 cursor-pointer items-center font-semibold focus-visible:outline-2 focus-visible:outline-ring">
              Configuración avanzada
            </summary>
            <div className="space-y-3 pt-3 text-sm text-muted-foreground">
              <p>
                {login
                  ? `Inicio de sesión con código de autorización y PKCE. ${form.usage === "public" ? "Cliente público, sin secreto." : "Cliente confidencial: guarda el secreto en tu backend."}`
                  : "Cliente confidencial con credenciales de servicio. Guarda el secreto en tu backend; no requiere URLs de retorno ni consentimiento de usuarios."}
              </p>
              {form.usage === "web" && (
                <label className="flex min-h-10 items-start gap-3 text-foreground">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={form.tokenExchange}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        tokenExchange: event.target.checked,
                      }))
                    }
                  />
                  <span>
                    <span className="block font-medium">
                      Permitir intercambio de tokens (token exchange)
                    </span>
                    <span className="block text-muted-foreground">
                      Para backends que solicitan a Access un token en nombre
                      del usuario. También requiere permisos y audiencias
                      compatibles.
                    </span>
                  </span>
                </label>
              )}
            </div>
          </details>
        </fieldset>

        {error && !conflict && (
          <p
            role="alert"
            className="mx-5 mb-5 rounded-md border border-destructive/30 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        {Object.keys(errors).length > 0 && (
          <p role="alert" className="mx-5 mb-5 text-sm text-destructive">
            Revisa los campos indicados antes de crear el cliente.
          </p>
        )}
        <CardFooter className="flex flex-col gap-4 border-t border-border px-5 py-4 sm:flex-row sm:justify-between">
          <p className="text-xs text-muted-foreground">
            {form.usage === "public"
              ? "Recibirás el ID del cliente. Este tipo de aplicación no utiliza secreto."
              : "El secreto se mostrará una sola vez al crear el cliente."}
          </p>
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
            <Button
              className="h-10"
              disabled={pending}
              variant="outline"
              render={<Link href={cancelHref} />}
            >
              Cancelar
            </Button>
            <Button
              className="h-10"
              type="submit"
              disabled={pending || !enabledApis.length}
              loading={pending}
            >
              {pending ? "Creando cliente…" : "Crear cliente"}
            </Button>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
