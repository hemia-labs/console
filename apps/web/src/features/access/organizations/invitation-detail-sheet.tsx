"use client";

import { Ban, RefreshCw } from "lucide-react";
import { useCallback } from "react";

import { ConsoleDataLoader } from "@/features/auth/console-data-loader";
import { Badge } from "@/components/zuno/badge";
import { Button } from "@/components/zuno/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/zuno/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { getInvitation } from "./api";
import { formatInvitationDate } from "./invitation-format";
import {
  invitationStatuses,
  type Invitation,
  type InvitationIdentity,
} from "./invitation-types";
import { InvitationStatusBadge } from "./invitation-status-badge";

function CompactItem({
  className,
  label,
  mono = false,
  value,
}: {
  className?: string;
  label: string;
  mono?: boolean;
  value: React.ReactNode;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-2xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd
        className={cn(
          "mt-0.5 truncate text-xs font-medium text-foreground",
          mono && "font-mono",
        )}
        title={typeof value === "string" ? value : undefined}
      >
        {value || "—"}
      </dd>
    </div>
  );
}

function IdentityBlock({
  empty,
  identity,
}: {
  empty: string;
  identity?: InvitationIdentity | null;
}) {
  if (!identity) {
    return <p className="text-xs text-muted-foreground">{empty}</p>;
  }

  const name = identity.displayName || identity.email || "Identidad";

  return (
    <div className="flex items-start gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-2xs font-semibold text-primary">
        {name.slice(0, 2).toUpperCase()}
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold">{name}</p>
        <p className="truncate text-2xs text-muted-foreground">
          {identity.email || "Sin email"}
        </p>
        {identity.identityType ? (
          <Badge
            className="mt-1 px-1.5 py-0 font-mono text-2xs font-normal leading-5"
            variant="secondary"
          >
            {identity.identityType}
          </Badge>
        ) : null}
      </div>
    </div>
  );
}

function DetailCard({
  children,
  description,
  title,
}: {
  children: React.ReactNode;
  description?: string;
  title: string;
}) {
  return (
    <Card className="rounded-lg shadow-none">
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-sm">{title}</CardTitle>
        {description ? (
          <CardDescription className="text-xs">{description}</CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="p-4 pt-0">{children}</CardContent>
    </Card>
  );
}

function InvitationDetailContent({
  invitation,
  onResend,
  onRevoke,
  pending,
}: {
  invitation: Invitation;
  onResend: (invitation: Invitation) => Promise<void>;
  onRevoke: (invitation: Invitation) => void;
  pending: boolean;
}) {
  const roles = invitation.roleCodes ?? [];
  const isPending = invitation.status === "pending";

  return (
    <div className="space-y-3">
      <DetailCard title="Resumen">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
          <CompactItem
            className="col-span-2 sm:col-span-1"
            label="Organización"
            value={invitation.organizationName || "Sin organización"}
          />
          <CompactItem
            label="Estado"
            value={invitationStatuses[invitation.status] ?? invitation.status}
          />
          <CompactItem
            label="Creada"
            value={formatInvitationDate(invitation.createdAt)}
          />
          <CompactItem
            label="Vence"
            value={formatInvitationDate(invitation.expiresAt)}
          />
          <CompactItem
            label="Aceptada"
            value={formatInvitationDate(invitation.acceptedAt)}
          />
          <CompactItem
            label="Revocada"
            value={formatInvitationDate(invitation.revokedAt)}
          />
        </dl>
      </DetailCard>

      <DetailCard
        description="Roles y alcance que recibirá la persona."
        title="Acceso"
      >
        <p className="text-2xs font-medium uppercase tracking-wide text-muted-foreground">
          Roles
        </p>
        <div className="mt-1 flex flex-wrap gap-1">
          {roles.length ? (
            roles.map((role) => (
              <Badge
                className="px-1.5 py-0 font-mono text-2xs font-normal leading-5"
                key={role}
                variant="secondary"
              >
                {role}
              </Badge>
            ))
          ) : (
            <span className="text-xs text-muted-foreground">
              Sin roles asignados
            </span>
          )}
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2">
          <CompactItem
            label="Producto"
            mono={Boolean(invitation.productCode)}
            value={invitation.productCode || "No asignado"}
          />
          <CompactItem
            label="Emisor permitido"
            value={invitation.identityIssuerHint || "Cualquier identidad"}
          />
        </dl>
      </DetailCard>

      <div className="grid gap-3 sm:grid-cols-2">
        <DetailCard title="Invitada por">
          <IdentityBlock
            empty="Sin información de quien invitó."
            identity={invitation.invitedBy}
          />
        </DetailCard>
        <DetailCard title="Aceptada por">
          <IdentityBlock
            empty={
              invitation.status === "pending"
                ? "Todavía no ha sido aceptada."
                : "Sin información de aceptación."
            }
            identity={invitation.acceptedBy}
          />
        </DetailCard>
      </div>

      <DetailCard
        description="Referencias internas de la invitación."
        title="Identificadores"
      >
        <dl className="space-y-2">
          <CompactItem label="ID de invitación" mono value={invitation.id} />
          <CompactItem
            label="ID de organización"
            mono
            value={invitation.organizationId}
          />
          <CompactItem
            label="Identidad que invitó"
            mono
            value={invitation.createdByIdentityId || "—"}
          />
          <CompactItem
            label="Identidad que aceptó"
            mono
            value={invitation.acceptedByIdentityId || "—"}
          />
        </dl>
      </DetailCard>

      {isPending ? (
        <div className="flex flex-col-reverse gap-2 border-t border-border pt-3 sm:flex-row sm:justify-end">
          <Button
            className="h-10"
            disabled={pending}
            onClick={() => onRevoke(invitation)}
            type="button"
            variant="outline"
          >
            <Ban className="size-4" aria-hidden="true" />
            Revocar invitación
          </Button>
          <Button
            className="h-10"
            disabled={pending}
            onClick={() => void onResend(invitation)}
            type="button"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Reenviar invitación
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function InvitationDetailSheet({
  invitation,
  onClose,
  onResend,
  onRevoke,
  open,
  pending = false,
  revision = 0,
}: {
  invitation: Invitation | null;
  onClose: () => void;
  onResend: (invitation: Invitation) => Promise<void>;
  onRevoke: (invitation: Invitation) => void;
  open: boolean;
  pending?: boolean;
  revision?: number;
}) {
  const load = useCallback(
    (signal: AbortSignal) => {
      if (!invitation) {
        return Promise.reject(new Error("Invitación no disponible"));
      }
      return getInvitation(invitation.id, { signal });
    },
    [invitation],
  );

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      {invitation ? (
        <SheetContent
          className="overflow-y-auto transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform data-[side=right]:w-full data-[side=right]:data-ending-style:translate-x-12 data-[side=right]:data-starting-style:translate-x-12 data-[side=right]:sm:max-w-xl motion-reduce:transition-none"
          side="right"
        >
          <SheetHeader className="border-b border-border p-4 pr-12">
            <div className="flex flex-wrap items-center gap-2">
              <SheetTitle className="break-all">
                {invitation.emailNormalized}
              </SheetTitle>
              <InvitationStatusBadge status={invitation.status} />
            </div>
            <SheetDescription className="break-all">
              Invitación en {invitation.organizationName || "la organización"}
            </SheetDescription>
          </SheetHeader>
          <div className="p-4">
            <ConsoleDataLoader
              key={revision}
              load={load}
              title="No se pudo cargar la invitación"
            >
              {(detail) => (
                <InvitationDetailContent
                  invitation={detail}
                  onResend={onResend}
                  onRevoke={onRevoke}
                  pending={pending}
                />
              )}
            </ConsoleDataLoader>
          </div>
        </SheetContent>
      ) : null}
    </Sheet>
  );
}
