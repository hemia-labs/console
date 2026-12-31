"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Eye,
  KeyRound,
  MoreHorizontal,
  Pencil,
  PowerOff,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/zuno/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/zuno/dropdown-menu";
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
import type { IdentityOAuthClient, OAuthClientStatus } from "./types";

export function clientActionAvailability(client: IdentityOAuthClient) {
  const active = client.status !== "deleted";
  return {
    rotate: active && client.type === "confidential",
    status: active,
    remove: active,
  };
}

export function OAuthClientActions({
  client,
  disabled,
  viewHref,
  editHref,
  onRotate,
  onStatus,
  onDelete,
}: {
  client: IdentityOAuthClient;
  disabled?: boolean;
  viewHref?: string;
  editHref?: string;
  onRotate: () => void | Promise<unknown>;
  onStatus: (status: OAuthClientStatus) => void | Promise<unknown>;
  onDelete: () => void | Promise<unknown>;
}) {
  const [action, setAction] = useState<"rotate" | "status" | "remove" | null>(
    null,
  );
  const allowed = clientActionAvailability(client);
  const suspended = client.status === "suspended";
  const title =
    action === "rotate"
      ? "Rotar secreto"
      : action === "remove"
        ? "Eliminar cliente"
        : suspended
          ? "Activar cliente"
          : "Suspender cliente";
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Acciones de ${client.clientId}`}
          disabled={disabled}
          type="button"
          render={<Button className="size-10" size="icon" variant="outline" />}
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          {viewHref && (
            <DropdownMenuItem
              className="min-h-10"
              render={<Link href={viewHref} />}
            >
              <Eye className="size-4" />
              Ver detalle
            </DropdownMenuItem>
          )}
          {editHref && client.status !== "deleted" && (
            <DropdownMenuItem
              className="min-h-10"
              render={<Link href={editHref} />}
            >
              <Pencil className="size-4" />
              Editar configuración
            </DropdownMenuItem>
          )}
          {allowed.rotate && (
            <DropdownMenuItem
              className="min-h-10"
              onClick={() => setAction("rotate")}
            >
              <KeyRound className="size-4" />
              Rotar secreto
            </DropdownMenuItem>
          )}
          {allowed.status && (
            <DropdownMenuItem
              className="min-h-10"
              onClick={() => setAction("status")}
            >
              {suspended ? (
                <CheckCircle2 className="size-4" />
              ) : (
                <PowerOff className="size-4" />
              )}
              {suspended ? "Activar cliente" : "Suspender cliente"}
            </DropdownMenuItem>
          )}
          {allowed.remove && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="min-h-10"
                variant="destructive"
                onClick={() => setAction("remove")}
              >
                <Trash2 className="size-4" />
                Eliminar cliente
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog
        open={action !== null}
        onOpenChange={(open) => {
          if (!open && !disabled) setAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {title}: {client.name || client.clientId}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {action === "rotate"
                ? "El secreto anterior dejará de funcionar. Actualiza tu aplicación con el nuevo secreto, que se mostrará una sola vez."
                : action === "remove"
                  ? "La aplicación dejará de poder iniciar flujos OAuth. No podrás recuperar este cliente desde Console."
                  : suspended
                    ? "La aplicación podrá volver a iniciar flujos OAuth."
                    : "La aplicación dejará de poder iniciar nuevos flujos OAuth hasta que la actives de nuevo."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={disabled} className="h-10">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              className="h-10"
              disabled={disabled}
              onClick={() => {
                if (disabled || !action || !allowed[action]) return;
                const confirmed = action;
                setAction(null);
                if (confirmed === "rotate") void onRotate();
                else if (confirmed === "remove") void onDelete();
                else void onStatus(suspended ? "active" : "suspended");
              }}
            >
              {title}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
