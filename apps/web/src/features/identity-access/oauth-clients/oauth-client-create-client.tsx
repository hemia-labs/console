"use client";

import { useCallback, useRef, useState } from "react";
import { ConsoleDataLoader } from "@/features/auth/console-data-loader";
import { getOAuthScopes, getOAuthApis } from "@/features/oauth-scopes/api";
import { apiErrorMessage } from "@/features/identity-access/components/identity-api-error";
import { ConsoleApiError } from "@/lib/console-api";
import { createOAuthClient } from "./api";
import { OAuthClientCreateForm } from "./oauth-client-create-form";
import { OAuthClientCreated } from "./oauth-client-created";
import type {
  CreateOAuthClientPayload,
  OAuthClientSecretResult,
} from "./types";

export function OAuthClientCreateClient({
  cancelHref,
}: {
  cancelHref: string;
}) {
  const loadCatalog = useCallback(async (signal: AbortSignal) => {
    const [scopeCatalog, apiCatalog] = await Promise.all([
      getOAuthScopes(signal),
      getOAuthApis(signal),
    ]);
    return { scopeCatalog, apiCatalog };
  }, []);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState<OAuthClientSecretResult | null>(null);
  const submitting = useRef(false);

  async function handleSubmit(payload: CreateOAuthClientPayload) {
    if (submitting.current) return;
    submitting.current = true;
    setError(null);
    setErrorStatus(null);
    setPending(true);
    try {
      const response = await createOAuthClient(payload);
      setCreated(response);
    } catch (error) {
      const status = error instanceof ConsoleApiError ? error.status : null;
      setErrorStatus(status);
      setError(
        status === 401
          ? "Tu sesión expiró. Vuelve a iniciar sesión para crear el cliente."
          : status === 403
            ? "Tu cuenta no tiene permiso para crear clientes OAuth. Solicita acceso a un administrador."
            : status === 429
              ? "Se realizaron demasiados intentos. Espera un momento y vuelve a intentar."
              : apiErrorMessage(error),
      );
    } finally {
      setPending(false);
      submitting.current = false;
    }
  }

  if (created)
    return <OAuthClientCreated client={created} returnHref={cancelHref} />;
  return (
    <ConsoleDataLoader
      load={loadCatalog}
      title="No se pudo cargar el catálogo de APIs y permisos"
    >
      {({ scopeCatalog, apiCatalog }) => (
        <OAuthClientCreateForm
          scopeCatalog={scopeCatalog}
          apiCatalog={apiCatalog}
          cancelHref={cancelHref}
          error={error}
          errorStatus={errorStatus}
          onSubmit={handleSubmit}
          pending={pending}
        />
      )}
    </ConsoleDataLoader>
  );
}
