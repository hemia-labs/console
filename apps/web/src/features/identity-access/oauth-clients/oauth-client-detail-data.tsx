"use client";

import { useCallback } from "react";
import { ConsoleDataLoader } from "@/features/auth/console-data-loader";
import { getOAuthScopes, getOAuthApis } from "@/features/oauth-scopes/api";
import { getOAuthClient } from "./api";
import { OAuthClientDetailClient } from "./oauth-client-detail-client";

export function OAuthClientDetailData({
  id,
  locale,
}: {
  id: string;
  locale: string;
}) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [client, scopeCatalog, apiCatalog] = await Promise.all([
        getOAuthClient(id, { signal }),
        getOAuthScopes(signal),
        getOAuthApis(signal),
      ]);
      return { client, scopeCatalog, apiCatalog };
    },
    [id],
  );
  return (
    <ConsoleDataLoader load={load} title="No se pudo cargar el cliente OAuth">
      {(data, refresh) => (
        <OAuthClientDetailClient
          {...data}
          locale={locale}
          onRefresh={refresh}
        />
      )}
    </ConsoleDataLoader>
  );
}
