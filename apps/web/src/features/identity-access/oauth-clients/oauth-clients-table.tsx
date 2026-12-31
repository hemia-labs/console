"use client";

import Link from "next/link";
import type { OAuthApi, OAuthScope } from "@/features/oauth-scopes/types";
import { KeyRound } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/zuno/button";
import { OAuthClientActions } from "./oauth-client-actions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { localizedHref } from "@/lib/nav";
import { OAuthClientStatusBadge } from "./oauth-client-status-badge";
import type { IdentityOAuthClient, OAuthClientStatus } from "./types";
import {
  joinList,
  oauthClientDate,
  oauthClientId,
  oauthClientStatus,
} from "./oauth-client-utils";

const MAX_VISIBLE_ITEMS = 2;

function MoreLabel({
  count,
  noun,
  title,
}: {
  count: number;
  noun: string;
  title: string;
}) {
  return (
    <p className="text-xs font-medium text-muted-foreground" title={title}>
      +{count} {noun}
      {count === 1 ? "" : "s"} más
    </p>
  );
}

export function OAuthClientsTable({
  clients,
  locale,
  onDelete,
  onRotateSecret,
  onStatus,
  pendingClientId,
  isFiltered = false,
  onClearFilters,
  apiCatalog = [],
  scopeCatalog = [],
}: {
  clients: IdentityOAuthClient[];
  apiCatalog?: OAuthApi[];
  scopeCatalog?: OAuthScope[];
  locale: string;
  onDelete: (client: IdentityOAuthClient) => void;
  onRotateSecret: (client: IdentityOAuthClient) => void;
  onStatus: (client: IdentityOAuthClient, status: OAuthClientStatus) => void;
  pendingClientId?: string | null;
  isFiltered?: boolean;
  onClearFilters: () => void;
}) {
  if (clients.length === 0) {
    return (
      <EmptyState
        className="min-h-64 rounded-none border-0 shadow-none"
        icon={<KeyRound className="size-5" />}
        description={
          isFiltered
            ? "Prueba con otra búsqueda o elimina los filtros aplicados."
            : "Crea un cliente para conectar tu primera aplicación a Hemia."
        }
        title={isFiltered ? "Sin resultados" : "Aún no hay clientes OAuth"}
        action={
          isFiltered ? (
            <Button className="h-10" onClick={onClearFilters} variant="outline">
              Limpiar filtros
            </Button>
          ) : (
            <Button
              className="h-10"
              render={
                <Link
                  href={localizedHref(locale, "/identity/oauth-clients/new")}
                />
              }
            >
              Crear cliente OAuth
            </Button>
          )
        }
      />
    );
  }

  return (
    <Table className="min-w-[1280px] table-fixed">
      <colgroup>
        <col className="w-[26%]" />
        <col className="w-[16%]" />
        <col className="w-[8%]" />
        <col className="w-[8%]" />
        <col className="w-[10%]" />
        <col className="w-[16%]" />
        <col className="w-[10%]" />
        <col className="w-[6%]" />
      </colgroup>
      <TableHeader>
        <TableRow className="bg-muted/30 hover:bg-muted/30">
          <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
            Cliente OAuth
          </TableHead>
          <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
            Servicios
          </TableHead>
          <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
            Tipo
          </TableHead>
          <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
            Estado
          </TableHead>
          <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
            Redirecciones
          </TableHead>
          <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
            Permisos
          </TableHead>
          <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
            Actualizado
          </TableHead>
          <TableHead className="w-20 px-4 py-3 text-right text-xs font-semibold text-muted-foreground">
            Acciones
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {clients.map((client) => {
          const id = oauthClientId(client);
          const status = oauthClientStatus(client);
          const pending = pendingClientId === id;
          const destinations = client.serviceDestinations ?? [];
          const extraDestinations = Math.max(
            destinations.length - MAX_VISIBLE_ITEMS,
            0,
          );
          const scopes = destinations.length
            ? Array.from(
                new Set([
                  ...(client.scopes ?? []),
                  ...destinations.flatMap((destination) => destination.scopes),
                ]),
              )
            : (client.scopes ?? []);
          const extraScopes = Math.max(scopes.length - MAX_VISIBLE_ITEMS, 0);

          return (
            <TableRow
              className="h-[72px] hover:bg-muted/30"
              key={id || client.clientId}
            >
              <TableCell className="whitespace-normal px-4 py-3">
                <Link
                  className="block max-w-full break-words text-sm font-semibold text-foreground hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                  title={client.clientId}
                  href={localizedHref(locale, `/identity/oauth-clients/${id}`)}
                >
                  {client.name || client.clientId}
                </Link>
                {client.name && (
                  <p
                    className="mt-1 truncate font-mono text-xs text-muted-foreground"
                    title={client.clientId}
                  >
                    {client.clientId}
                  </p>
                )}
                <p
                  className="mt-1 line-clamp-3 break-words text-xs text-muted-foreground"
                  title={client.description || undefined}
                >
                  {client.description || "Sin descripción de su función"}
                </p>
              </TableCell>
              <TableCell className="px-4 py-3 text-sm">
                {destinations.length ? (
                  <div className="space-y-1">
                    {destinations
                      .slice(0, MAX_VISIBLE_ITEMS)
                      .map((destination) => (
                        <p
                          className="truncate font-medium"
                          key={destination.resource}
                          title={`${destination.audience} · ${destination.resource}`}
                        >
                          {apiCatalog.find(
                            (api) => api.audience === destination.audience,
                          )?.name || destination.audience}
                        </p>
                      ))}
                    {extraDestinations > 0 ? (
                      <MoreLabel
                        count={extraDestinations}
                        noun="servicio"
                        title={destinations
                          .map(
                            (destination) =>
                              `${destination.audience} · ${destination.resource}`,
                          )
                          .join("\n")}
                      />
                    ) : null}
                  </div>
                ) : (
                  <p className="truncate" title={client.audience}>
                    {apiCatalog.find((api) => api.audience === client.audience)
                      ?.name ||
                      client.audience ||
                      "No disponible"}
                  </p>
                )}
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                {client.type === "confidential" ? "Confidencial" : "Público"}
              </TableCell>
              <TableCell className="px-4 py-3">
                <OAuthClientStatusBadge status={status} />
              </TableCell>
              <TableCell className="max-w-[220px] px-4 py-3 text-sm text-muted-foreground">
                <p className="truncate" title={joinList(client.redirectUris)}>
                  {joinList(client.redirectUris)}
                </p>
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                {scopes.length ? (
                  <div className="space-y-1">
                    {scopes.slice(0, MAX_VISIBLE_ITEMS).map((scope) => (
                      <p
                        className="truncate font-mono text-xs leading-5"
                        key={
                          scopeCatalog.find((item) => item.code === scope)
                            ?.name || scope
                        }
                        title={
                          scopeCatalog.find((item) => item.code === scope)
                            ?.name || scope
                        }
                      >
                        {scopeCatalog.find((item) => item.code === scope)
                          ?.name || scope}
                      </p>
                    ))}
                    {extraScopes > 0 ? (
                      <MoreLabel
                        count={extraScopes}
                        noun="permiso"
                        title={scopes.join("\n")}
                      />
                    ) : null}
                  </div>
                ) : (
                  <p className="text-xs">Sin permisos</p>
                )}
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                {oauthClientDate(client, "updated")}
              </TableCell>
              <TableCell className="px-4 py-3 text-right">
                <OAuthClientActions
                  client={client}
                  disabled={pending || !id}
                  viewHref={localizedHref(
                    locale,
                    `/identity/oauth-clients/${id}`,
                  )}
                  editHref={localizedHref(
                    locale,
                    `/identity/oauth-clients/${id}/edit`,
                  )}
                  onRotate={() => onRotateSecret(client)}
                  onStatus={(nextStatus) => onStatus(client, nextStatus)}
                  onDelete={() => onDelete(client)}
                />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
