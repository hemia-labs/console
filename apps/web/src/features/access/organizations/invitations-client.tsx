"use client";

import {
  Ban,
  ChevronLeft,
  ChevronRight,
  Mail,
  Plus,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { Badge } from "@/components/zuno/badge";
import { Button } from "@/components/zuno/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { apiErrorMessage } from "@/features/identity-access/components/identity-api-error";
import { consoleApi } from "@/lib/console-api";
import { InvitationDetailSheet } from "./invitation-detail-sheet";
import { formatInvitationDate } from "./invitation-format";
import { InvitationStatusBadge } from "./invitation-status-badge";
import type { Invitation, InvitationPage } from "./invitation-types";

export function InvitationsClient({
  locale = "es",
  page = 1,
  organizationId,
  showCreate = true,
}: {
  locale?: string;
  page?: number;
  organizationId?: string;
  showCreate?: boolean;
}) {
  const [items, setItems] = useState<Invitation[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [revokeTarget, setRevokeTarget] = useState<Invitation | null>(null);
  const [detailTarget, setDetailTarget] = useState<Invitation | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [revision, setRevision] = useState(0);
  const limit = 25;
  const offset = (page - 1) * limit;
  const listHref = `/${locale}/access/invitations`;
  const newHref = `${listHref}/new${organizationId ? `?organization=${encodeURIComponent(organizationId)}` : ""}`;
  const pageHref = (number: number) =>
    `${listHref}?page=${number}${organizationId ? `&organization=${encodeURIComponent(organizationId)}` : ""}`;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setItems([]);
    consoleApi
      .get<InvitationPage>("/access/invitations", {
        query: { limit, offset, organization_id: organizationId },
      })
      .then((data) => {
        if (active) {
          setItems(data.items);
          setTotal(data.total);
        }
      })
      .catch((e) => {
        if (active) setError(apiErrorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [offset, organizationId, revision]);

  async function action(id: string, action: "resend" | "revoke") {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await consoleApi.post<Invitation>(
        `/access/invitations/${id}/${action}`,
      );
      setMessage(
        action === "revoke"
          ? "Invitación revocada."
          : result.delivery === "sent"
            ? "Invitación reenviada. El enlace anterior dejó de funcionar."
            : "El reenvío falló. Intenta de nuevo.",
      );
      setRevision((value) => value + 1);
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setPending(false);
      setRevokeTarget(null);
    }
  }

  function openDetail(item: Invitation) {
    setDetailTarget(item);
    setDetailOpen(true);
  }

  function requestRevoke(item: Invitation) {
    setDetailOpen(false);
    setRevokeTarget(item);
  }

  return (
    <section
      aria-busy={loading || pending}
      aria-label="Listado de invitaciones"
      className="space-y-5"
    >
      {message ? (
        <p
          className="rounded-lg border border-border bg-muted/50 p-4 text-sm"
          role="status"
        >
          {message}
        </p>
      ) : null}

      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-3 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span aria-live="polite" className="text-sm text-muted-foreground">
              {total} {total === 1 ? "invitación" : "invitaciones"}
            </span>
            {organizationId ? (
              <Badge variant="secondary">De esta organización</Badge>
            ) : (
              <Badge variant="secondary">Todas las invitaciones</Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {showCreate ? (
              <Button className="h-10" render={<Link href={newHref} />}>
                <Plus className="size-4" aria-hidden="true" />
                Nueva invitación
              </Button>
            ) : null}
            <Button
              aria-label="Recargar invitaciones"
              className="size-10"
              disabled={loading || pending}
              onClick={() => setRevision((value) => value + 1)}
              size="icon"
              variant="ghost"
            >
              <RefreshCw className="size-4" />
            </Button>
          </div>
        </div>

        <div className="border-t border-border">
          {loading ? (
            <div
              className="flex items-center justify-center gap-2 px-6 py-16 text-sm text-muted-foreground"
              role="status"
            >
              <RefreshCw
                className="size-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              Cargando invitaciones…
            </div>
          ) : null}

          {!loading && error ? (
            <ErrorState
              actionLabel="Reintentar"
              className="min-h-64 rounded-none border-0 shadow-none"
              error={new Error(error)}
              onRetry={() => setRevision((value) => value + 1)}
              title="No se pudieron cargar las invitaciones"
            />
          ) : null}

          {!loading && !error && items.length === 0 ? (
            <EmptyState
              action={
                offset ? undefined : (
                  <Button className="h-10" render={<Link href={newHref} />}>
                    <Plus className="size-4" aria-hidden="true" />
                    Nueva invitación
                  </Button>
                )
              }
              className="min-h-64 rounded-none border-0 shadow-none"
              description={
                offset
                  ? "Vuelve a la página anterior para consultar las invitaciones."
                  : "Las invitaciones que envíes aparecerán aquí para consultar su estado."
              }
              icon={<Mail className="size-5" />}
              title={
                offset
                  ? "No hay invitaciones en esta página"
                  : "Aún no hay invitaciones"
              }
            />
          ) : null}

          {!loading && !error && items.length > 0 ? (
            <div className="overflow-x-auto">
              <Table className="min-w-[980px]">
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
                      Destinatario
                    </TableHead>
                    <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
                      Organización
                    </TableHead>
                    <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
                      Estado
                    </TableHead>
                    <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
                      Creada
                    </TableHead>
                    <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
                      Vence
                    </TableHead>
                    <TableHead className="w-44 px-4 py-3 text-right text-xs font-semibold text-muted-foreground">
                      Acciones
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow
                      className="h-[72px] hover:bg-muted/30"
                      key={item.id}
                    >
                      <TableCell className="px-4 py-3">
                        <button
                          aria-label={`Ver detalle de la invitación a ${item.emailNormalized}`}
                          className="block max-w-64 truncate text-left font-semibold hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                          onClick={() => openDetail(item)}
                          type="button"
                        >
                          {item.emailNormalized}
                        </button>
                      </TableCell>
                      <TableCell className="max-w-56 px-4 py-3 text-sm whitespace-normal text-muted-foreground">
                        {item.organizationName ?? "—"}
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <InvitationStatusBadge status={item.status} />
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                        {item.createdAt ? (
                          <time dateTime={item.createdAt}>
                            {formatInvitationDate(item.createdAt)}
                          </time>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                        <time dateTime={item.expiresAt}>
                          {formatInvitationDate(item.expiresAt)}
                        </time>
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        {item.status === "pending" ? (
                          <div className="flex justify-end gap-1">
                            <Button
                              aria-label={`Reenviar invitación a ${item.emailNormalized}`}
                              className="h-10"
                              disabled={pending}
                              onClick={() => void action(item.id, "resend")}
                              type="button"
                              variant="ghost"
                            >
                              <RefreshCw className="size-4" aria-hidden="true" />
                              Reenviar
                            </Button>
                            <Button
                              aria-label={`Revocar invitación a ${item.emailNormalized}`}
                              className="h-10 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              disabled={pending}
                              onClick={() => requestRevoke(item)}
                              type="button"
                              variant="ghost"
                            >
                              <Ban className="size-4" aria-hidden="true" />
                              Revocar
                            </Button>
                          </div>
                        ) : (
                          <span className="block text-right text-sm text-muted-foreground">
                            —
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4 text-sm text-muted-foreground">
          <p aria-live="polite">
            {items.length
              ? `${offset + 1}–${Math.min(offset + items.length, total)} de ${total}`
              : total}{" "}
            {total === 1 ? "invitación" : "invitaciones"}
          </p>
          <div className="flex gap-2">
            <Button
              className="h-10"
              disabled={loading || pending || page <= 1}
              render={<Link href={pageHref(page - 1)} />}
              variant="outline"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
              Anterior
            </Button>
            <Button
              className="h-10"
              disabled={loading || pending || offset + limit >= total}
              render={<Link href={pageHref(page + 1)} />}
              variant="outline"
            >
              Siguiente
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      <InvitationDetailSheet
        invitation={detailTarget}
        onClose={() => setDetailOpen(false)}
        onResend={async (item) => {
          await action(item.id, "resend");
          setDetailOpen(false);
        }}
        onRevoke={requestRevoke}
        open={detailOpen}
        pending={pending}
        revision={revision}
      />

      <AlertDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => {
          if (!open && !pending) setRevokeTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Revocar invitación?</AlertDialogTitle>
            <AlertDialogDescription>
              El enlace enviado a{" "}
              <span className="font-medium break-all text-foreground">
                {revokeTarget?.emailNormalized}
              </span>{" "}
              dejará de funcionar. Podrás enviar una nueva invitación después.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-10" disabled={pending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              className="h-10"
              disabled={pending}
              onClick={() => {
                if (revokeTarget) void action(revokeTarget.id, "revoke");
              }}
              variant="destructive"
            >
              {pending ? "Revocando…" : "Revocar invitación"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
