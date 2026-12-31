"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/zuno/button";
import { ConsoleDataLoader } from "@/features/auth/console-data-loader";
import { getOAuthConnectionSettings } from "./api";
import type { IdentityOAuthClient, OAuthConnectionSettings } from "./types";

export function connectionConfiguration(
  client: IdentityOAuthClient,
  provider: OAuthConnectionSettings,
) {
  const login = client.grantTypes?.includes("authorization_code");
  return {
    issuer: provider.issuer,
    client_id: client.clientId,
    audience: client.audience,
    ...(login
      ? {
          authorization_endpoint: provider.authorizationUrl,
          redirect_uris: client.redirectUris ?? [],
          pkce: "S256",
        }
      : {}),
    token_endpoint: provider.tokenUrl,
    jwks_uri: provider.jwksUrl,
    grant_types: client.grantTypes ?? [],
    scopes: client.scopes ?? [],
    ...(client.serviceDestinations != null
      ? {
          services: client.serviceDestinations.map((destination) => ({
            resource: destination.resource,
            audience: destination.audience,
            scopes: destination.scopes,
          })),
        }
      : {}),
  };
}

function ConnectionValues({
  client,
  settings,
}: {
  client: IdentityOAuthClient;
  settings: OAuthConnectionSettings;
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const text = JSON.stringify(
    connectionConfiguration(client, settings),
    null,
    2,
  );
  return (
    <div className="space-y-3 pt-4">
      <p className="text-sm text-muted-foreground">
        {client.type === "confidential"
          ? "Valores para configurar tu aplicación. El secreto se guarda aparte, únicamente en tu backend."
          : "Valores para configurar tu aplicación. Este cliente utiliza PKCE y no necesita secreto."}
      </p>
      <pre
        className="max-h-96 overflow-auto rounded-md border border-border bg-muted p-4 text-xs"
        tabIndex={0}
      >
        {text}
      </pre>
      <Button
        aria-label={copied ? "Configuración copiada" : "Copiar configuración"}
        className="h-10"
        variant="outline"
        type="button"
        onClick={async () => {
          setError(false);
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
          } catch {
            setCopied(false);
            setError(true);
          }
        }}
      >
        <span role="status">
          {copied ? "Configuración copiada" : "Copiar configuración"}
        </span>
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          No se pudo copiar. Selecciona la configuración y cópiala manualmente.
        </p>
      )}
    </div>
  );
}

export function OAuthClientConnection({
  client,
}: {
  client: IdentityOAuthClient;
}) {
  const [open, setOpen] = useState(false);
  const load = useCallback(
    (signal: AbortSignal) => getOAuthConnectionSettings({ signal }),
    [],
  );
  return (
    <details
      className="rounded-lg border border-border bg-card p-5"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="min-h-10 cursor-pointer content-center text-base font-semibold focus-visible:outline-2 focus-visible:outline-ring">
        Configuración de conexión
      </summary>
      {open && (
        <ConsoleDataLoader
          load={load}
          title="No se pudo cargar la configuración de conexión"
        >
          {(settings) => (
            <ConnectionValues client={client} settings={settings} />
          )}
        </ConsoleDataLoader>
      )}
    </details>
  );
}
