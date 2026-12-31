"use client";

import { Tabs } from "@base-ui/react/tabs";
import { useState } from "react";

import { StatusBadge, type StatusBadgeTone } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  IdentityEvent,
  IdentityExternalAccount,
  IdentityOAuthConsent,
  IdentitySession,
  IdentityUserDetails,
} from "@/features/identity-access/types";
import { SessionDetailSheet } from "./session-detail-sheet";
import {
  eventActor,
  eventTypeLabel,
  externalProviderLabel,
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

const tabClassName =
  "inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[active]:border-primary data-[active]:text-foreground";

function TabLabel({ children, count }: { children: string; count: number }) {
  return (
    <>
      {children}
      <span className="rounded-full bg-muted px-2 py-0.5 text-2xs font-semibold text-muted-foreground">
        {count}
      </span>
    </>
  );
}

function EmptySection({ children }: { children: React.ReactNode }) {
  return <p className="p-5 text-sm text-muted-foreground">{children}</p>;
}

function TableHeaderCell({ children }: { children: React.ReactNode }) {
  return (
    <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
      {children}
    </TableHead>
  );
}

function ExternalAccountsTable({
  accounts,
}: {
  accounts: IdentityExternalAccount[];
}) {
  if (!accounts.length) {
    return <EmptySection>Sin cuentas externas vinculadas.</EmptySection>;
  }

  return (
    <Table className="min-w-[760px]">
      <TableHeader>
        <TableRow>
          <TableHeaderCell>Proveedor</TableHeaderCell>
          <TableHeaderCell>ID de cuenta</TableHeaderCell>
          <TableHeaderCell>Email</TableHeaderCell>
          <TableHeaderCell>Verificado</TableHeaderCell>
          <TableHeaderCell>Vinculada</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {accounts.map((account) => (
          <TableRow key={account.id}>
            <TableCell className="px-4 py-3 text-sm font-medium">
              {externalProviderLabel(account.provider)}
            </TableCell>
            <TableCell className="px-4 py-3">
              <p
                className="max-w-[260px] truncate font-mono text-xs"
                title={account.providerAccountId}
              >
                {account.providerAccountId}
              </p>
            </TableCell>
            <TableCell className="px-4 py-3 text-sm">
              {account.email}
            </TableCell>
            <TableCell className="px-4 py-3">
              <StatusBadge
                label={account.emailVerified ? "Sí" : "No"}
                tone={account.emailVerified ? "success" : "muted"}
              />
            </TableCell>
            <TableCell className="px-4 py-3 text-sm text-muted-foreground">
              {formatUserDate(account.createdAt)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function SessionsTable({
  sessions,
  userId,
}: {
  sessions: IdentitySession[];
  userId: string;
}) {
  const [selectedSession, setSelectedSession] = useState<IdentitySession | null>(
    null,
  );
  const [sheetOpen, setSheetOpen] = useState(false);

  function openSession(session: IdentitySession) {
    setSelectedSession(session);
    setSheetOpen(true);
  }

  if (!sessions.length) {
    return <EmptySection>Sin sesiones registradas.</EmptySection>;
  }

  return (
    <>
      <Table className="min-w-[980px]">
        <TableHeader>
          <TableRow>
            <TableHeaderCell>Dispositivo</TableHeaderCell>
            <TableHeaderCell>IP</TableHeaderCell>
            <TableHeaderCell>Estado</TableHeaderCell>
            <TableHeaderCell>Creada</TableHeaderCell>
            <TableHeaderCell>Expira</TableHeaderCell>
            <TableHeaderCell>Revocada</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sessions.map((session) => {
            const state = sessionState(session);
            return (
              <TableRow
                className="group/row cursor-pointer focus-visible:outline-2 focus-visible:outline-ring"
                key={session.id}
                onClick={() => openSession(session)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openSession(session);
                  }
                }}
                tabIndex={0}
                title="Ver detalle de la sesión"
              >
                <TableCell className="px-4 py-3">
                  <p
                    className="max-w-[340px] truncate text-sm font-medium underline-offset-4 group-hover/row:underline"
                    title={session.deviceName || undefined}
                  >
                    {session.deviceName || "Sin nombre"}
                  </p>
                  {session.userAgent &&
                  session.userAgent !== session.deviceName ? (
                    <p
                      className="max-w-[340px] truncate text-xs text-muted-foreground"
                      title={session.userAgent}
                    >
                      {session.userAgent}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell className="px-4 py-3 font-mono text-xs">
                  {session.ipAddress || "—"}
                </TableCell>
                <TableCell className="px-4 py-3">
                  <StatusBadge
                    label={sessionStateLabel(session)}
                    tone={sessionTones[state]}
                  />
                </TableCell>
                <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                  {formatUserDate(session.createdAt)}
                </TableCell>
                <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                  {formatUserDate(session.expiresAt)}
                </TableCell>
                <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                  {session.revokedAt ? formatUserDate(session.revokedAt) : "—"}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <SessionDetailSheet
        onClose={() => setSheetOpen(false)}
        open={sheetOpen}
        session={selectedSession}
        userId={userId}
      />
    </>
  );
}

function ConsentsTable({ consents }: { consents: IdentityOAuthConsent[] }) {
  if (!consents.length) {
    return <EmptySection>Sin consentimientos OAuth registrados.</EmptySection>;
  }

  return (
    <Table className="min-w-[840px]">
      <TableHeader>
        <TableRow>
          <TableHeaderCell>Cliente</TableHeaderCell>
          <TableHeaderCell>Scopes</TableHeaderCell>
          <TableHeaderCell>Otorgado</TableHeaderCell>
          <TableHeaderCell>Revocado</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {consents.map((consent) => (
          <TableRow key={consent.id}>
            <TableCell className="px-4 py-3">
              <p className="text-sm font-medium">
                {consent.clientName || consent.clientId}
              </p>
              {consent.clientName ? (
                <p className="font-mono text-xs text-muted-foreground">
                  {consent.clientId}
                </p>
              ) : null}
            </TableCell>
            <TableCell className="px-4 py-3">
              <div className="flex max-w-[420px] flex-wrap gap-1">
                {consent.scopes.map((scope) => (
                  <span
                    className="rounded bg-muted px-1.5 py-0.5 font-mono text-2xs text-muted-foreground"
                    key={scope}
                  >
                    {scope}
                  </span>
                ))}
              </div>
            </TableCell>
            <TableCell className="px-4 py-3 text-sm text-muted-foreground">
              {formatUserDate(consent.grantedAt)}
            </TableCell>
            <TableCell className="px-4 py-3 text-sm text-muted-foreground">
              {consent.revokedAt ? formatUserDate(consent.revokedAt) : "Vigente"}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function EventsTable({ events }: { events: IdentityEvent[] }) {
  if (!events.length) {
    return <EmptySection>Sin eventos de identidad registrados.</EmptySection>;
  }

  return (
    <Table className="min-w-[720px]">
      <TableHeader>
        <TableRow>
          <TableHeaderCell>Evento</TableHeaderCell>
          <TableHeaderCell>Actor</TableHeaderCell>
          <TableHeaderCell>Fecha</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {events.map((event) => (
          <TableRow key={event.id}>
            <TableCell className="px-4 py-3 text-sm font-medium">
              {eventTypeLabel(event.type)}
            </TableCell>
            <TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
              {eventActor(event.payload) || "—"}
            </TableCell>
            <TableCell className="px-4 py-3 text-sm text-muted-foreground">
              {formatUserDate(event.createdAt)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export type UserDetailTab =
  | "external-accounts"
  | "sessions"
  | "consents"
  | "events";

export function UserDetailSections({
  defaultTab = "external-accounts",
  details,
  userId,
}: {
  defaultTab?: UserDetailTab;
  details: IdentityUserDetails;
  userId: string;
}) {
  return (
    <section
      aria-labelledby="user-security-activity"
      className="overflow-hidden rounded-lg border border-border bg-card shadow-sm"
    >
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-base font-semibold" id="user-security-activity">
          Seguridad y actividad
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Cuentas vinculadas, sesiones, consentimientos OAuth y eventos de
          identidad.
        </p>
      </div>

      <Tabs.Root defaultValue={defaultTab}>
        <div className="border-b border-border px-5">
          <Tabs.List
            aria-label="Seguridad y actividad del usuario"
            className="flex flex-wrap gap-x-5"
          >
            <Tabs.Tab className={tabClassName} value="external-accounts">
              <TabLabel count={details.externalAccounts.length}>
                Cuentas externas
              </TabLabel>
            </Tabs.Tab>
            <Tabs.Tab className={tabClassName} value="sessions">
              <TabLabel count={details.sessions.length}>Sesiones</TabLabel>
            </Tabs.Tab>
            <Tabs.Tab className={tabClassName} value="consents">
              <TabLabel count={details.consents.length}>
                Consentimientos
              </TabLabel>
            </Tabs.Tab>
            <Tabs.Tab className={tabClassName} value="events">
              <TabLabel count={details.events.length}>Eventos</TabLabel>
            </Tabs.Tab>
          </Tabs.List>
        </div>

        <Tabs.Panel value="external-accounts">
          <ExternalAccountsTable accounts={details.externalAccounts} />
        </Tabs.Panel>
        <Tabs.Panel value="sessions">
          <SessionsTable sessions={details.sessions} userId={userId} />
        </Tabs.Panel>
        <Tabs.Panel value="consents">
          <ConsentsTable consents={details.consents} />
        </Tabs.Panel>
        <Tabs.Panel value="events">
          <EventsTable events={details.events} />
        </Tabs.Panel>
      </Tabs.Root>
    </section>
  );
}
