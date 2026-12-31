"use client";

import { ConsoleDataLoader } from "@/features/auth/console-data-loader";
import { getOAuthScopes, getOAuthApis } from "@/features/oauth-scopes/api";
import { listOAuthClients } from "./api";
import { OAuthClientsClient } from "./oauth-clients-client";

const load = async (signal: AbortSignal) => {
  const [clients, apiCatalog, scopeCatalog] = await Promise.all([
    listOAuthClients({}, { signal }),
    getOAuthApis(signal),
    getOAuthScopes(signal),
  ]);
  return { clients, apiCatalog, scopeCatalog };
};
export function OAuthClientsData({ locale }: { locale: string }) {
  return (
    <ConsoleDataLoader
      load={load}
      title="No se pudieron cargar los clientes OAuth"
    >
      {(data, refresh) => (
        <OAuthClientsClient {...data} locale={locale} onRefresh={refresh} />
      )}
    </ConsoleDataLoader>
  );
}
