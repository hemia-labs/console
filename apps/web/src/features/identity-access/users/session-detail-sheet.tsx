"use client";

import { useCallback } from "react";

import { ConsoleDataLoader } from "@/features/auth/console-data-loader";
import { StatusBadge, type StatusBadgeTone } from "@/components/status-badge";
import { Badge } from "@/components/zuno/badge";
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
import type {
  IdentitySession,
  IdentitySessionAuthorizationCode,
  IdentitySessionDetails,
  IdentitySessionOAuthToken,
  IdentitySessionRefreshToken,
} from "@/features/identity-access/types";
import { cn } from "@/lib/utils";
import { getSessionDetails } from "./api";
import {
  formatUserDate,
  sessionState,
  sessionStateLabel,
} from "./user-utils";

const sessionTones: Record<ReturnType<typeof sessionState>, StatusBadgeTone> = {
  active: "success",
  expired: "warning",
  inactive: "muted",
  revoked: "danger",
};

function tokenState(expiresAt: string, revokedAt: null | string) {
  if (revokedAt) return { label: "Revocado", tone: "danger" as const };
  const expires = new Date(expiresAt).getTime();
  if (!Number.isNaN(expires) && expires <= Date.now()) {
    return { label: "Expirado", tone: "warning" as const };
  }
  return { label: "Vigente", tone: "success" as const };
}

function refreshTokenState(token: IdentitySessionRefreshToken) {
  if (token.isRevoked || token.revokedAt) {
    return { label: "Revocado", tone: "danger" as const };
  }
  if (token.isUsed) return { label: "Usado", tone: "muted" as const };
  const expires = new Date(token.expiresAt).getTime();
  if (!Number.isNaN(expires) && expires <= Date.now()) {
    return { label: "Expirado", tone: "warning" as const };
  }
  return { label: "Vigente", tone: "success" as const };
}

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
        {value || "No disponible"}
      </dd>
    </div>
  );
}

function ScopeList({ scopes }: { scopes: string[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {scopes.map((scope) => (
        <Badge
          className="px-1.5 py-0 font-mono text-2xs font-normal leading-5"
          key={scope}
          variant="secondary"
        >
          {scope}
        </Badge>
      ))}
    </div>
  );
}

function CompactCard({
  children,
  count,
  description,
  title,
}: {
  children: React.ReactNode;
  count: number;
  description: string;
  title: string;
}) {
  return (
    <Card className="rounded-lg shadow-none">
      <CardHeader className="flex-row items-center justify-between gap-2 p-4 pb-2">
        <div className="min-w-0">
          <CardTitle className="text-sm">{title}</CardTitle>
          <CardDescription className="text-xs">{description}</CardDescription>
        </div>
        <Badge className="text-2xs" variant="secondary">
          {count}
        </Badge>
      </CardHeader>
      <CardContent className="p-4 pt-0">{children}</CardContent>
    </Card>
  );
}

function OAuthTokenItem({
  group,
}: {
  group: {
    audience: null | string;
    clientId: string;
    clientName: null | string;
    count: number;
    latest: IdentitySessionOAuthToken;
    scopes: string[];
  };
}) {
  const { latest } = group;
  const state = tokenState(latest.expiresAt, latest.revokedAt);

  return (
    <div className="border-b border-border py-2.5 first:pt-0 last:border-0 last:pb-0">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold">
            {group.clientName || group.clientId}
          </p>
          <p
            className="truncate font-mono text-2xs text-muted-foreground"
            title={`${group.clientId}${group.audience ? ` · ${group.audience}` : ""}`}
          >
            {group.clientId}
            {group.audience ? ` · ${group.audience}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {group.count > 1 ? (
            <Badge className="text-2xs" variant="outline">
              {group.count}x
            </Badge>
          ) : null}
          <StatusBadge label={state.label} tone={state.tone} />
        </div>
      </div>

      <div className="mt-1.5">
        <ScopeList scopes={group.scopes} />
      </div>

      <p className="mt-1.5 truncate text-2xs text-muted-foreground">
        Creado {formatUserDate(latest.createdAt)} · Expira{" "}
        {formatUserDate(latest.expiresAt)}
        {latest.revokedAt
          ? ` · Revocado ${formatUserDate(latest.revokedAt)}`
          : ""}
      </p>
    </div>
  );
}

function groupOAuthTokens(tokens: IdentitySessionOAuthToken[]) {
  const groups = new Map<
    string,
    {
      audience: null | string;
      clientId: string;
      clientName: null | string;
      count: number;
      latest: IdentitySessionOAuthToken;
      scopes: string[];
    }
  >();

  for (const token of tokens) {
    const key = `${token.clientId}:${token.audience ?? ""}`;
    const current = groups.get(key);

    if (!current) {
      groups.set(key, {
        audience: token.audience,
        clientId: token.clientId,
        clientName: token.clientName,
        count: 1,
        latest: token,
        scopes: token.scopes,
      });
      continue;
    }

    current.count += 1;
    current.scopes = Array.from(new Set([...current.scopes, ...token.scopes]));
    if (
      new Date(token.createdAt).getTime() >
      new Date(current.latest.createdAt).getTime()
    ) {
      current.latest = token;
    }
  }

  return Array.from(groups.values());
}

function AuthorizationCodeItem({
  code,
}: {
  code: IdentitySessionAuthorizationCode;
}) {
  return (
    <div className="border-b border-border py-2.5 first:pt-0 last:border-0 last:pb-0">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-semibold">
          {code.clientName || code.clientId}
        </p>
        <Badge className="text-2xs" variant={code.usedAt ? "secondary" : "outline"}>
          {code.usedAt ? "Usado" : "Pendiente"}
        </Badge>
      </div>
      <p
        className="truncate font-mono text-2xs text-muted-foreground"
        title={`${code.clientId}${code.audience ? ` · ${code.audience}` : ""}`}
      >
        {code.clientId}
        {code.audience ? ` · ${code.audience}` : ""}
      </p>
      <p
        className="mt-1 truncate rounded bg-muted px-2 py-1 font-mono text-2xs text-muted-foreground"
        title={code.redirectUri}
      >
        {code.redirectUri}
      </p>
      <div className="mt-1.5">
        <ScopeList scopes={code.scopes} />
      </div>
      <p className="mt-1.5 truncate text-2xs text-muted-foreground">
        Creado {formatUserDate(code.createdAt)} · Expira{" "}
        {formatUserDate(code.expiresAt)}
        {code.usedAt ? ` · Usado ${formatUserDate(code.usedAt)}` : ""}
      </p>
    </div>
  );
}

function RefreshTokenItem({ token }: { token: IdentitySessionRefreshToken }) {
  const state = refreshTokenState(token);
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border py-2 first:pt-0 last:border-0 last:pb-0">
      <div className="min-w-0">
        <p className="truncate font-mono text-2xs" title={token.id}>
          {token.id}
        </p>
        <p className="truncate text-2xs text-muted-foreground">
          Creado {formatUserDate(token.createdAt)} · Expira{" "}
          {formatUserDate(token.expiresAt)}
          {token.usedAt ? ` · Usado ${formatUserDate(token.usedAt)}` : ""}
          {token.revokedAt
            ? ` · Revocado ${formatUserDate(token.revokedAt)}`
            : ""}
        </p>
      </div>
      <StatusBadge label={state.label} tone={state.tone} />
    </div>
  );
}

function SessionDetailContent({ details }: { details: IdentitySessionDetails }) {
  const { session } = details;
  const state = sessionState(session);
  const oauthClients = groupOAuthTokens(details.oauthTokens);

  return (
    <div className="space-y-3">
      <Card className="rounded-lg shadow-none">
        <CardHeader className="flex-row items-center justify-between gap-2 p-4 pb-2">
          <CardTitle className="text-sm">Resumen</CardTitle>
          <StatusBadge
            label={sessionStateLabel(session)}
            tone={sessionTones[state]}
          />
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
            <CompactItem
              label="Dispositivo"
              value={session.deviceName || "Sin nombre"}
            />
            <CompactItem label="IP" mono value={session.ipAddress || "—"} />
            <CompactItem
              label="Creada"
              value={formatUserDate(session.createdAt)}
            />
            <CompactItem
              label="Expira"
              value={formatUserDate(session.expiresAt)}
            />
            <CompactItem
              label="Revocada"
              value={
                session.revokedAt ? formatUserDate(session.revokedAt) : "—"
              }
            />
            <CompactItem
              label="Último refresco"
              value={formatUserDate(session.updatedAt)}
            />
            <CompactItem
              className="col-span-2 sm:col-span-3"
              label="User-agent"
              value={
                <span className="line-clamp-2 break-all text-2xs font-normal text-muted-foreground">
                  {session.userAgent || "No disponible"}
                </span>
              }
            />
          </dl>
        </CardContent>
      </Card>

      <div className="grid gap-3 lg:grid-cols-2">
        <CompactCard
          count={oauthClients.length}
          description="Aplicaciones autorizadas"
          title="Clientes OAuth"
        >
          {oauthClients.length ? (
            oauthClients.map((group) => (
              <OAuthTokenItem
                group={group}
                key={`${group.clientId}:${group.audience ?? ""}`}
              />
            ))
          ) : (
            <p className="text-xs text-muted-foreground">
              Sin clientes OAuth.
            </p>
          )}
        </CompactCard>

        <CompactCard
          count={details.authorizationCodes.length}
          description="Códigos emitidos"
          title="Códigos de autorización"
        >
          {details.authorizationCodes.length ? (
            details.authorizationCodes.map((code) => (
              <AuthorizationCodeItem code={code} key={code.id} />
            ))
          ) : (
            <p className="text-xs text-muted-foreground">
              Sin códigos de autorización.
            </p>
          )}
        </CompactCard>
      </div>

      <CompactCard
        count={details.refreshTokens.length}
        description="Rotación y estado"
        title="Refresh tokens"
      >
        {details.refreshTokens.length ? (
          details.refreshTokens.map((token) => (
            <RefreshTokenItem key={token.id} token={token} />
          ))
        ) : (
          <p className="text-xs text-muted-foreground">Sin refresh tokens.</p>
        )}
      </CompactCard>
    </div>
  );
}

export function SessionDetailSheet({
  onClose,
  open,
  session,
  userId,
}: {
  onClose: () => void;
  open: boolean;
  session: IdentitySession | null;
  userId: string;
}) {
  const load = useCallback(
    (signal: AbortSignal) => {
      if (!session) return Promise.reject(new Error("Sesión no disponible"));
      return getSessionDetails(userId, session.id, { signal });
    },
    [session, userId],
  );

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      {session ? (
        <SheetContent
          className="overflow-y-auto transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform data-[side=right]:w-full data-[side=right]:data-ending-style:translate-x-12 data-[side=right]:data-starting-style:translate-x-12 data-[side=right]:sm:max-w-5xl data-[side=right]:xl:max-w-6xl motion-reduce:transition-none"
          side="right"
        >
          <SheetHeader className="border-b border-border p-4 pr-12">
            <SheetTitle>Detalle de sesión</SheetTitle>
            <SheetDescription className="break-all">
              {session.deviceName || "Sesión"} · {session.id}
            </SheetDescription>
          </SheetHeader>
          <div className="p-4">
            <ConsoleDataLoader load={load} title="No se pudo cargar la sesión">
              {(details) => <SessionDetailContent details={details} />}
            </ConsoleDataLoader>
          </div>
        </SheetContent>
      ) : null}
    </Sheet>
  );
}
