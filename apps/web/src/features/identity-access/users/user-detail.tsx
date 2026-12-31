"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, type ReactNode } from "react";

import { useBreadcrumbTitle } from "@/components/breadcrumb-context";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/zuno/avatar";
import {
  PageHeader,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderHeading,
} from "@/components/zuno/page-header";
import { ConsoleDataLoader } from "@/features/auth/console-data-loader";
import { IdentityStatusBadge } from "@/features/identity-access/components/identity-status-badge";
import type {
  IdentityUser,
  IdentityUserDetails,
} from "@/features/identity-access/types";
import { getUser, getUserDetails } from "./api";
import { UserDetailSections } from "./user-detail-sections";
import {
  formatUserDate,
  userDisplayName,
  userInitials,
  userStatus,
} from "./user-utils";

function DetailItem({
  label,
  mono = false,
  value,
}: {
  label: string;
  mono?: boolean;
  value: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={
          mono
            ? "mt-1 break-all font-mono text-xs"
            : "mt-1 break-words text-sm font-medium text-foreground"
        }
      >
        {value || "No disponible"}
      </dd>
    </div>
  );
}

function UserDetail({
  details,
  user,
}: {
  details: IdentityUserDetails;
  user: IdentityUser;
}) {
  const pathname = usePathname();
  const { setTitle } = useBreadcrumbTitle();
  const name = userDisplayName(user);

  useEffect(() => {
    setTitle({ pathname, label: name });
    return () => setTitle(null);
  }, [pathname, name, setTitle]);

  return (
    <div className="space-y-6">
      <PageHeader className="items-start sm:items-center">
        <PageHeaderContent>
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <Avatar size="lg" className="bg-secondary text-primary">
              {user.avatarUrl ? (
                <AvatarImage alt="" src={user.avatarUrl} />
              ) : null}
              <AvatarFallback className="bg-transparent text-sm font-bold text-inherit">
                {userInitials(user)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <PageHeaderHeading className="break-all text-2xl font-bold text-heading">
                  {name}
                </PageHeaderHeading>
                <IdentityStatusBadge status={String(userStatus(user))} />
              </div>
              <PageHeaderDescription>
                {user.email || "Sin email"}
              </PageHeaderDescription>
            </div>
          </div>
        </PageHeaderContent>
      </PageHeader>

      <section
        aria-labelledby="user-overview"
        className="overflow-hidden rounded-lg border border-border bg-card shadow-sm"
      >
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold" id="user-overview">
            Información general
          </h2>
        </div>
        <dl className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem label="ID de usuario" mono value={user.id} />
          <DetailItem label="Email" value={user.email} />
          <DetailItem label="Usuario" value={user.username} />
          <DetailItem label="Nombre" value={user.firstName} />
          <DetailItem label="Apellido" value={user.lastName} />
          <DetailItem
            label="Estado"
            value={<IdentityStatusBadge status={String(userStatus(user))} />}
          />
        </dl>
      </section>

      <section
        aria-labelledby="user-activity"
        className="overflow-hidden rounded-lg border border-border bg-card shadow-sm"
      >
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold" id="user-activity">
            Actividad
          </h2>
        </div>
        <dl className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem label="Creado" value={formatUserDate(user.createdAt)} />
          <DetailItem
            label="Actualizado"
            value={formatUserDate(user.updatedAt)}
          />
          <DetailItem
            label="Último inicio de sesión"
            value={formatUserDate(user.lastLoginAt)}
          />
          <DetailItem
            label="Bloqueado"
            value={formatUserDate(user.lockedAt)}
          />
          <DetailItem
            label="Eliminado"
            value={formatUserDate(user.deletedAt)}
          />
        </dl>
      </section>

      <UserDetailSections details={details} userId={user.id} />
    </div>
  );
}

export function UserDetailData({ id }: { id: string }) {
  const load = useCallback(async (signal: AbortSignal) => {
    const [user, details] = await Promise.all([
      getUser(id, { signal }),
      getUserDetails(id, { signal }),
    ]);

    return { details, user };
  }, [id]);

  return (
    <ConsoleDataLoader load={load} title="No se pudo cargar el usuario">
      {({ details, user }) => <UserDetail details={details} user={user} />}
    </ConsoleDataLoader>
  );
}
