"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useBreadcrumbTitle } from "@/components/breadcrumb-context";
import { PageHeader } from "@/components/page-header";

import { apiErrorMessage } from "@/features/identity-access/components/identity-api-error";
import type { OAuthScope, OAuthApi } from "@/features/oauth-scopes/types";
import { updateOAuthClient } from "./api";
import { OAuthClientForm } from "./oauth-client-form";
import type {
  CreateOAuthClientPayload,
  IdentityOAuthClient,
  UpdateOAuthClientPayload,
} from "./types";

export function OAuthClientEditClient({
  cancelHref,
  client,
  scopeCatalog,
  apiCatalog,
}: {
  cancelHref: string;
  client: IdentityOAuthClient;
  scopeCatalog?: OAuthScope[];
  apiCatalog?: OAuthApi[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { setTitle } = useBreadcrumbTitle();
  useEffect(() => {
    setTitle({ pathname, label: client.clientId });
    return () => setTitle(null);
  }, [pathname, client.clientId, setTitle]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(
    payload: CreateOAuthClientPayload | UpdateOAuthClientPayload,
  ) {
    if (pending) return;
    setError(null);
    setPending(true);

    try {
      if (payload.type !== undefined && payload.type !== client.type)
        throw new Error(
          "El tipo no se cambia al editar. Crea otro cliente para usar un tipo diferente.",
        );
      const changes = { ...payload };
      delete changes.type;
      await updateOAuthClient(client.id, changes);
      router.push(cancelHref);
      router.refresh();
    } catch (error) {
      setError(apiErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Editar cliente OAuth"
        description={`Actualiza la configuración de ${client.clientId}.`}
      />
      <OAuthClientForm
        cancelHref={cancelHref}
        scopeCatalog={scopeCatalog}
        apiCatalog={apiCatalog}
        client={client}
        error={error}
        mode="edit"
        onSubmit={handleSubmit}
        pending={pending}
      />
    </div>
  );
}
