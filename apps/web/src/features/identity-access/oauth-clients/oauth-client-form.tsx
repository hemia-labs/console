"use client";

import Link from "next/link";
import { ScopePicker } from "@/features/oauth-scopes/scope-picker";
import type { OAuthScope, OAuthApi } from "@/features/oauth-scopes/types";
import { AlertCircle, ChevronDown, Save, X } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/zuno/button";
import { Badge } from "@/components/zuno/badge";
import { Card, CardFooter } from "@/components/zuno/card";
import { Switch } from "@/components/zuno/switch";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/zuno/dropdown-menu";
import { Input } from "@/components/zuno/input";
import { Label } from "@/components/zuno/label";
import { Textarea } from "@/components/ui/textarea";
import type {
  CreateOAuthClientPayload,
  IdentityOAuthClient,
  OAuthClientStatus,
  OAuthClientType,
  OAuthServiceDestination,
  UpdateOAuthClientPayload,
} from "./types";
import { formatLines, parseLines } from "./oauth-client-utils";

const grantTypeOptions = [
  {
    description: "Código de autorización",
    label: "authorization_code",
    value: "authorization_code",
  },
  {
    description: "Credenciales de cliente",
    label: "client_credentials",
    value: "client_credentials",
  },
  {
    description: "Renovación de tokens",
    label: "refresh_token",
    value: "refresh_token",
  },
  {
    description: "Intercambio de tokens",
    label: "urn:ietf:params:oauth:grant-type:token-exchange",
    value: "urn:ietf:params:oauth:grant-type:token-exchange",
  },
] as const;

const responseTypeOptions = [
  { description: "Código de autorización", label: "code", value: "code" },
] as const;

function FormField({
  children,
  className,
  htmlFor,
  label,
}: {
  children: ReactNode;
  className?: string;
  htmlFor: string;
  label: string;
}) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Label className="text-sm font-semibold" htmlFor={htmlFor}>
        {label}
      </Label>
      {children}
    </div>
  );
}

type MultiSelectOption = {
  description: string;
  label: string;
  value: string;
};

function OAuthMultiSelect({
  id,
  label,
  onChange,
  options,
  placeholder,
  value,
  disabled,
  removable,
}: {
  disabled?: boolean;
  removable?: boolean;
  id: string;
  label: string;
  onChange: (value: string[]) => void;
  options: readonly MultiSelectOption[];
  placeholder: string;
  value: string[];
}) {
  const [configuredValues] = useState(value);
  const customValues = [...new Set([...configuredValues, ...value])].filter(
    (item) => !options.some((option) => option.value === item),
  );
  function toggleValue(nextValue: string, checked: boolean) {
    if (checked) {
      onChange([...new Set([...value, nextValue])]);
      return;
    }

    onChange(value.filter((item) => item !== nextValue));
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              className="h-auto min-h-10 w-full whitespace-normal bg-card px-3 py-2 text-left font-normal [&>span]:w-full [&>span]:gap-3"
              variant="outline"
            />
          }
          disabled={disabled}
          id={id}
          type="button"
        >
          <span className="flex min-w-0 flex-1 flex-wrap gap-1">
            {value.length ? (
              removable ? (
                <span>{value.length} seleccionados</span>
              ) : (
                value.map((item) => (
                  <Badge
                    key={item}
                    title={item}
                    className="max-w-full truncate font-mono text-xs"
                    variant="secondary"
                  >
                    {item}
                  </Badge>
                ))
              )
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className="max-h-80 w-96 max-w-[calc(100vw-2rem)] overflow-y-auto"
          sideOffset={6}
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>{label}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {[
              ...options,
              ...customValues.map((item) => ({
                value: item,
                label: item,
                description: "Valor configurado",
              })),
            ].map((option) => (
              <DropdownMenuCheckboxItem
                className="min-h-10"
                checked={value.includes(option.value)}
                disabled={disabled}
                key={option.value}
                onCheckedChange={(checked) =>
                  toggleValue(option.value, checked)
                }
              >
                <span className="grid min-w-0 gap-0.5">
                  <span className="truncate font-medium">
                    {option.description}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {option.label}
                  </span>
                </span>
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {removable && value.length > 0 ? (
        <div
          className="flex flex-wrap gap-2"
          aria-label="Permisos seleccionados"
        >
          {value.map((scope) => (
            <Badge
              key={scope}
              variant="secondary"
              className="max-w-full gap-1 pl-2 pr-0"
            >
              <span className="min-w-0 break-all font-mono text-xs">
                {scope}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled}
                className="size-8 shrink-0"
                aria-label={`Quitar permiso ${scope}`}
                onClick={() => onChange(value.filter((item) => item !== scope))}
              >
                <X className="size-3" aria-hidden="true" />
              </Button>
            </Badge>
          ))}
        </div>
      ) : null}
    </>
  );
}

export type OAuthClientFormState = {
  name: string;
  description: string;
  destinationMode: boolean;
  serviceDestinations: OAuthServiceDestination[];
  hadServiceDestinations: boolean;
  audience: string;
  clientId: string;
  grantTypes: string[];
  redirectUris: string;
  requiresConsent: boolean;
  responseTypes: string[];
  scopes: string[];
  status: OAuthClientStatus;
  type: OAuthClientType;
};

export function initialState(
  client?: IdentityOAuthClient,
): OAuthClientFormState {
  return {
    destinationMode: Boolean(client?.serviceDestinations?.length),
    hadServiceDestinations: Boolean(client?.serviceDestinations?.length),
    serviceDestinations: (client?.serviceDestinations ?? []).map((d) => ({
      ...d,
      scopes: [...d.scopes],
    })),
    audience: client?.audience ? String(client.audience) : "",
    clientId: client?.clientId ? String(client.clientId) : "",
    name: client?.name ?? "",
    description: client?.description ?? "",
    grantTypes: client
      ? (client.grantTypes ?? []).map(String)
      : ["authorization_code", "client_credentials", "refresh_token"],
    redirectUris: formatLines(client?.redirectUris),
    requiresConsent: Boolean(client?.requiresConsent),
    responseTypes: client ? (client.responseTypes ?? []).map(String) : ["code"],
    scopes: client ? (client.scopes ?? []).map(String) : [],
    status: (client?.status as OAuthClientStatus | undefined) ?? "active",
    type: (client?.type as OAuthClientType | undefined) ?? "confidential",
  };
}

export function buildPayload(
  form: OAuthClientFormState,
): CreateOAuthClientPayload {
  return {
    ...(form.destinationMode
      ? {
          serviceDestinations: form.serviceDestinations.map((d) => ({
            resource: d.resource.trim(),
            audience: d.audience.trim(),
            scopes: [
              ...new Set(d.scopes.map((scope) => scope.trim()).filter(Boolean)),
            ],
          })),
        }
      : form.hadServiceDestinations
        ? { serviceDestinations: null }
        : {}),
    audience: form.audience.trim(),
    clientId: form.clientId.trim(),
    name: form.name.trim(),
    description: form.description.trim(),
    grantTypes: form.grantTypes,
    redirectUris: parseLines(form.redirectUris),
    requiresConsent: form.requiresConsent,
    responseTypes: form.responseTypes,
    scopes: form.scopes,
    status: form.status,
    type: form.type,
  };
}

export function validateDestinationForm(
  form: OAuthClientFormState,
): string | null {
  if (!form.destinationMode) return null;
  if (
    (form.grantTypes.includes("client_credentials") &&
      form.type !== "confidential") ||
    !form.grantTypes.some((grant) =>
      ["authorization_code", "client_credentials"].includes(grant),
    )
  )
    return "Los permisos por API requieren authorization_code o client_credentials.";
  if (!form.serviceDestinations.length || form.serviceDestinations.length > 32)
    return "Agrega entre 1 y 32 destinos.";
  const resources = new Set<string>();
  const audiences = new Set<string>();
  for (const destination of form.serviceDestinations) {
    const resource = destination.resource.trim();
    const audience = destination.audience.trim();
    try {
      const url = new URL(resource);
      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.hash ||
        resource.length > 2048
      )
        return "Cada destino debe ser una URL HTTP o HTTPS sin fragmento.";
    } catch {
      return "Revisa la URL de cada destino.";
    }
    if (!audience || audience.length > 160)
      return "Cada destino necesita una audiencia de hasta 160 caracteres.";
    if (resources.has(resource) || audiences.has(audience))
      return "No repitas URLs ni audiencias entre destinos.";
    resources.add(resource);
    audiences.add(audience);
    const scopes = destination.scopes
      .map((scope) => scope.trim())
      .filter(Boolean);
    if (
      !scopes.length ||
      scopes.length > 100 ||
      scopes.some(
        (scope) =>
          scope.length > 160 || !/^[\x21\x23-\x5B\x5D-\x7E]+$/.test(scope),
      )
    )
      return "Cada destino necesita entre 1 y 100 scopes válidos, sin espacios.";
  }
  return null;
}

export function OAuthClientForm({
  cancelHref,
  client,
  error,
  mode,
  onSubmit,
  pending,
  scopeCatalog = [],
  apiCatalog = [],
}: {
  cancelHref: string;
  client?: IdentityOAuthClient;
  error?: string | null;
  mode: "create" | "edit";
  onSubmit: (
    payload: CreateOAuthClientPayload | UpdateOAuthClientPayload,
  ) => Promise<void>;
  pending?: boolean;
  scopeCatalog?: OAuthScope[];
  apiCatalog?: OAuthApi[];
}) {
  const [form, setForm] = useState<OAuthClientFormState>(() =>
    initialState(client),
  );

  const primaryApi = apiCatalog.find((api) => api.audience === form.audience);
  const protocolCodes = new Set(
    scopeCatalog
      .filter((scope) => scope.kind === "protocol")
      .map((scope) => scope.code),
  );

  const [destinationError, setDestinationError] = useState<string | null>(null);
  function update<K extends keyof OAuthClientFormState>(
    key: K,
    value: OAuthClientFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const destinationError = validateDestinationForm(form);
    setDestinationError(destinationError);
    if (destinationError) return;
    await onSubmit(buildPayload(form));
  }

  const protocol = (code: string) =>
    protocolCodes.has(code) ||
    [
      "openid",
      "profile",
      "email",
      "offline_access",
      "address",
      "phone",
    ].includes(code);
  const mainDestination = form.serviceDestinations.find(
    (destination) => destination.audience === form.audience,
  );
  const showPrimaryRow = !form.destinationMode || !mainDestination;

  function choosePrimary(audience: string) {
    const oldScopes = form.scopes.filter((code) => !protocol(code));
    let destinations = form.serviceDestinations.map((destination) => ({
      ...destination,
      scopes: [...destination.scopes],
    }));
    if (form.destinationMode && oldScopes.length) {
      const old = destinations.find(
        (destination) => destination.audience === form.audience,
      );
      if (old) old.scopes = [...new Set([...old.scopes, ...oldScopes])];
      else if (primaryApi?.resource)
        destinations = [
          ...destinations,
          {
            audience: form.audience,
            resource: primaryApi.resource,
            scopes: oldScopes,
          },
        ];
      else {
        setDestinationError(
          "Completa la URL del servicio principal en el catálogo antes de cambiarlo.",
        );
        return;
      }
    }
    setDestinationError(null);
    setForm({
      ...form,
      audience,
      scopes: form.scopes.filter(protocol),
      serviceDestinations: destinations,
    });
  }

  const primaryApiPicker = (
    <FormField htmlFor="audience" label="Servicio principal *">
      <select
        id="audience"
        required
        className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
        value={form.audience}
        onChange={(event) => choosePrimary(event.target.value)}
      >
        <option value="">Selecciona un servicio</option>
        {apiCatalog
          .filter((api) => api.enabled || api.audience === form.audience)
          .map((api) => (
            <option key={api.id} value={api.audience}>
              {api.name}
              {!api.enabled ? " · Deshabilitado" : ""}
            </option>
          ))}
        {form.audience &&
          !apiCatalog.some((api) => api.audience === form.audience) && (
            <option value={form.audience}>
              {form.audience} (no registrado)
            </option>
          )}
      </select>
    </FormField>
  );

  return (
    <Card className="overflow-hidden rounded-lg shadow-sm">
      <form onSubmit={handleSubmit} aria-busy={pending || undefined}>
        <fieldset disabled={pending} className="min-w-0 divide-y divide-border">
          <section
            className="space-y-5 p-5"
            aria-labelledby="client-general-heading"
          >
            <h2 id="client-general-heading" className="text-base font-semibold">
              Datos de la aplicación
            </h2>
            <div className="grid items-start gap-5 sm:grid-cols-2">
              <FormField htmlFor="client-name" label="Nombre de la aplicación">
                <Input
                  id="client-name"
                  className="h-10"
                  maxLength={200}
                  value={form.name}
                  onChange={(event) => update("name", event.target.value)}
                />
              </FormField>
              <FormField htmlFor="clientId" label="ID del cliente *">
                <Input
                  id="clientId"
                  className="h-10 font-mono"
                  required
                  maxLength={120}
                  value={form.clientId}
                  onChange={(event) => update("clientId", event.target.value)}
                />
              </FormField>
            </div>
            <FormField
              htmlFor="client-description"
              label="¿Para qué se utiliza este cliente OAuth?"
            >
              <Textarea
                id="client-description"
                rows={2}
                maxLength={2000}
                value={form.description}
                onChange={(event) => update("description", event.target.value)}
              />
            </FormField>
            {(form.grantTypes.includes("authorization_code") ||
              form.redirectUris) && (
              <FormField htmlFor="redirectUris" label="URLs de retorno">
                <Textarea
                  className="font-mono text-sm"
                  id="redirectUris"
                  rows={2}
                  placeholder="https://mi-app.com/auth/callback"
                  value={form.redirectUris}
                  onChange={(event) =>
                    update("redirectUris", event.target.value)
                  }
                />
              </FormField>
            )}
          </section>

          <section
            className="space-y-5 p-5"
            aria-labelledby="client-services-heading"
          >
            <h2
              id="client-services-heading"
              className="text-base font-semibold"
            >
              Servicios autorizados
            </h2>
            {showPrimaryRow && (
              <div className="space-y-3">
                {primaryApiPicker}
                <FormField
                  htmlFor="scopes"
                  label="Permisos del servicio principal"
                >
                  <ScopePicker
                    id="scopes"
                    disabled={pending}
                    scopes={scopeCatalog
                      .filter(
                        (scope) =>
                          scope.kind === "api" &&
                          primaryApi?.enabled &&
                          primaryApi.scopes.includes(scope.code),
                      )
                      .map((scope) => ({
                        ...scope,
                        audience: form.audience,
                        resource: primaryApi?.resource ?? null,
                      }))}
                    value={form.scopes
                      .filter((code) => !protocol(code))
                      .map((code) => ({ code, audience: form.audience }))}
                    onChange={(refs) =>
                      update("scopes", [
                        ...form.scopes.filter(protocol),
                        ...refs.map((ref) => ref.code),
                      ])
                    }
                  />
                </FormField>
              </div>
            )}
            {form.destinationMode &&
              form.serviceDestinations.map((destination, index) => {
                const principal = destination.audience === form.audience;
                const change = (value: Partial<OAuthServiceDestination>) =>
                  update(
                    "serviceDestinations",
                    form.serviceDestinations.map((item, i) =>
                      i === index ? { ...item, ...value } : item,
                    ),
                  );
                return (
                  <div
                    className="space-y-3 border-b border-border pb-5 last:border-0"
                    key={index}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      {principal ? (
                        <span className="rounded bg-secondary px-2 py-1 text-xs font-medium text-primary">
                          Principal
                        </span>
                      ) : (
                        <Button
                          type="button"
                          className="h-10"
                          variant="ghost"
                          onClick={() => choosePrimary(destination.audience)}
                        >
                          Usar como principal
                        </Button>
                      )}
                      <Button
                        type="button"
                        className="ml-auto h-10"
                        variant="outline"
                        disabled={pending || principal}
                        title={
                          principal
                            ? "Elige otro servicio principal antes de quitar este."
                            : undefined
                        }
                        onClick={() =>
                          update(
                            "serviceDestinations",
                            form.serviceDestinations.filter(
                              (_, i) => i !== index,
                            ),
                          )
                        }
                      >
                        Quitar servicio {index + 1}
                      </Button>
                    </div>
                    <FormField
                      htmlFor={`resource-${index}`}
                      label={
                        principal
                          ? "Servicio principal *"
                          : `Servicio ${index + 1} *`
                      }
                    >
                      <select
                        id={`resource-${index}`}
                        required
                        className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                        value={destination.audience}
                        disabled={principal}
                        onChange={(event) => {
                          const api = apiCatalog.find(
                            (api) => api.audience === event.target.value,
                          );
                          change({
                            audience: api?.audience ?? "",
                            resource: api?.resource ?? "",
                            scopes: [],
                          });
                        }}
                      >
                        <option value="">Selecciona un servicio</option>
                        {apiCatalog
                          .filter(
                            (api) =>
                              (api.enabled &&
                                api.resource &&
                                !form.serviceDestinations.some(
                                  (item) =>
                                    item.audience === api.audience &&
                                    item !== destination,
                                )) ||
                              api.audience === destination.audience,
                          )
                          .map((api) => (
                            <option key={api.id} value={api.audience}>
                              {api.name}
                            </option>
                          ))}
                        {destination.audience &&
                          !apiCatalog.some(
                            (api) => api.audience === destination.audience,
                          ) && (
                            <option value={destination.audience}>
                              {destination.audience} (no registrado)
                            </option>
                          )}
                      </select>
                    </FormField>
                    <FormField
                      htmlFor={`destination-scopes-${index}`}
                      label="Permisos"
                    >
                      <ScopePicker
                        id={`destination-scopes-${index}`}
                        disabled={pending}
                        scopes={scopeCatalog
                          .filter(
                            (scope) =>
                              scope.kind === "api" &&
                              apiCatalog.some(
                                (api) =>
                                  api.enabled &&
                                  api.audience === destination.audience &&
                                  api.resource === destination.resource &&
                                  api.scopes.includes(scope.code),
                              ),
                          )
                          .map((scope) => ({
                            ...scope,
                            audience: destination.audience,
                            resource: destination.resource,
                          }))}
                        value={[
                          ...new Set([
                            ...destination.scopes,
                            ...(principal
                              ? form.scopes.filter((code) => !protocol(code))
                              : []),
                          ]),
                        ].map((code) => ({
                          code,
                          audience: destination.audience,
                        }))}
                        onChange={(refs) => {
                          const selected = refs.map((ref) => ref.code);
                          setForm((current) => ({
                            ...current,
                            ...(principal
                              ? {
                                  scopes: [
                                    ...current.scopes.filter(protocol),
                                    ...selected.filter((code) =>
                                      current.scopes.includes(code),
                                    ),
                                  ],
                                }
                              : {}),
                            serviceDestinations:
                              current.serviceDestinations.map((item, i) =>
                                i === index
                                  ? { ...item, scopes: selected }
                                  : item,
                              ),
                          }));
                        }}
                      />
                    </FormField>
                    <p className="break-all text-xs text-muted-foreground">
                      {destination.resource}
                    </p>
                  </div>
                );
              })}
            <Button
              type="button"
              variant="outline"
              className="h-10"
              disabled={pending || form.serviceDestinations.length >= 32}
              onClick={() => {
                const primaryScopes = form.scopes.filter(
                  (code) => !protocol(code),
                );
                if (
                  !form.destinationMode &&
                  primaryScopes.length &&
                  !primaryApi?.resource
                ) {
                  setDestinationError(
                    "Completa la URL del servicio principal en el catálogo antes de agregar otro servicio.",
                  );
                  return;
                }
                setForm((current) => ({
                  ...current,
                  destinationMode: true,
                  serviceDestinations: [
                    ...current.serviceDestinations,
                    ...(!current.destinationMode &&
                    primaryScopes.length &&
                    primaryApi?.resource
                      ? [
                          {
                            audience: current.audience,
                            resource: primaryApi.resource,
                            scopes: primaryScopes,
                          },
                        ]
                      : []),
                    { resource: "", audience: "", scopes: [] },
                  ],
                }));
              }}
            >
              Agregar servicio
            </Button>
            {destinationError && (
              <p role="alert" className="text-sm text-destructive">
                {destinationError}
              </p>
            )}
          </section>

          <section
            className="space-y-4 p-5"
            aria-labelledby="client-user-data-heading"
          >
            <h2
              id="client-user-data-heading"
              className="text-base font-semibold"
            >
              Datos del usuario y sesión
            </h2>
            <FormField
              htmlFor="protocol-scopes"
              label="Datos y permisos de sesión"
            >
              <ScopePicker
                descriptiveProtocolLabels
                id="protocol-scopes"
                disabled={pending}
                scopes={scopeCatalog
                  .filter((scope) => scope.kind === "protocol")
                  .map((scope) => ({
                    ...scope,
                    audience: form.audience,
                    resource: null,
                  }))}
                value={form.scopes
                  .filter(protocol)
                  .map((code) => ({ code, audience: form.audience }))}
                onChange={(refs) =>
                  update("scopes", [
                    ...form.scopes.filter((code) => !protocol(code)),
                    ...refs.map((ref) => ref.code),
                  ])
                }
              />
            </FormField>
            {form.grantTypes.includes("authorization_code") && (
              <label className="flex min-h-10 items-center justify-between gap-3 text-sm">
                <span>Pedir al usuario que apruebe los permisos</span>
                <Switch
                  aria-label="Pedir al usuario que apruebe los permisos"
                  checked={form.requiresConsent}
                  onCheckedChange={(checked) =>
                    update("requiresConsent", checked)
                  }
                />
              </label>
            )}
          </section>

          <details className="p-5">
            <summary className="min-h-10 cursor-pointer content-center font-semibold focus-visible:outline-2 focus-visible:outline-ring">
              Configuración avanzada
            </summary>
            <div className="grid gap-5 pt-4 sm:grid-cols-2">
              <FormField htmlFor="type" label="Tipo de cliente">
                <Input
                  id="type"
                  className="h-10"
                  readOnly
                  value={
                    form.type === "public"
                      ? "Público · sin secreto"
                      : "Confidencial · con secreto"
                  }
                />
                <p className="text-xs text-muted-foreground">
                  El tipo se define al crear. Crea otro cliente para cambiarlo.
                </p>
              </FormField>
              <FormField
                htmlFor="primary-api-url"
                label="URL del servicio principal"
              >
                <Input
                  id="primary-api-url"
                  className="h-10"
                  readOnly
                  value={primaryApi?.resource ?? ""}
                />
              </FormField>
              <FormField htmlFor="grantTypes" label="Flujos OAuth">
                <OAuthMultiSelect
                  disabled={pending}
                  id="grantTypes"
                  label="Flujos OAuth"
                  onChange={(value) => update("grantTypes", value)}
                  options={grantTypeOptions.filter(
                    (option) =>
                      form.type === "confidential" ||
                      option.value !== "client_credentials",
                  )}
                  placeholder="Selecciona los flujos"
                  value={form.grantTypes}
                />
              </FormField>
              <FormField htmlFor="responseTypes" label="Tipos de respuesta">
                <OAuthMultiSelect
                  disabled={pending}
                  id="responseTypes"
                  label="Tipos de respuesta"
                  onChange={(value) => update("responseTypes", value)}
                  options={responseTypeOptions}
                  placeholder="Selecciona los tipos de respuesta"
                  value={form.responseTypes}
                />
              </FormField>
            </div>
            {form.hadServiceDestinations && (
              <div className="mt-5 space-y-2">
                <label className="flex min-h-10 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={form.destinationMode}
                    onChange={(event) => {
                      update("destinationMode", event.target.checked);
                      setDestinationError(null);
                    }}
                  />
                  Configurar permisos por servicio
                </label>
                {!form.destinationMode && (
                  <p role="alert" className="text-sm text-destructive">
                    Al guardar se eliminarán los permisos por servicio. Solo
                    quedarán los permisos generales del servicio principal.
                  </p>
                )}
              </div>
            )}
          </details>
        </fieldset>
        {error && (
          <div
            role="alert"
            className="mx-5 mb-5 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertCircle className="size-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}
        <CardFooter className="flex flex-col gap-3 border-t border-border p-5 sm:flex-row sm:justify-end">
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
            disabled={pending}
            loading={pending}
            type="submit"
          >
            <Save className="size-4" />
            {mode === "edit" ? "Guardar cambios" : "Crear cliente"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
