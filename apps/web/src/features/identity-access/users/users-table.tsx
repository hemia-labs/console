"use client";

import {
  CheckCircle2,
  LockKeyhole,
  MoreHorizontal,
  Pencil,
  Trash2,
  UnlockKeyhole,
  UserRound,
  UserX,
} from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/zuno/button";
import { Avatar, AvatarFallback } from "@/components/zuno/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/zuno/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { IdentityStatusBadge } from "@/features/identity-access/components/identity-status-badge";
import type { IdentityUser, UserStatus } from "@/features/identity-access/types";
import { localizedHref } from "@/lib/nav";
import { userDate, userDisplayName, userId, userInitials, userStatus } from "./user-utils";

export function UsersTable({
  isFiltered = false,
  locale,
  onClearFilters,
  onDelete,
  onEdit,
  onLock,
  onStatus,
  onUnlock,
  pendingUserId,
  users,
}: {
  isFiltered?: boolean;
  locale: string;
  onClearFilters?: () => void;
  onDelete: (user: IdentityUser) => void;
  onEdit: (user: IdentityUser) => void;
  onLock: (user: IdentityUser) => void;
  onStatus: (user: IdentityUser, status: UserStatus) => void;
  onUnlock: (user: IdentityUser) => void;
  pendingUserId?: string | null;
  users: IdentityUser[];
}) {
  if (users.length === 0) {
    return (
      <EmptyState
        action={
          isFiltered ? (
            <Button
              className="h-10"
              onClick={() => onClearFilters?.()}
              variant="outline"
            >
              Limpiar filtros
            </Button>
          ) : (
            <Button
              className="h-10"
              render={
                <Link href={localizedHref(locale, "/identity/users/new")} />
              }
            >
              Crear usuario
            </Button>
          )
        }
        className="min-h-64 rounded-none border-0 shadow-none"
        description={
          isFiltered
            ? "Prueba con otra búsqueda o elimina los filtros aplicados."
            : "Crea un usuario para comenzar."
        }
        icon={<UserRound className="size-5" />}
        title={isFiltered ? "Sin resultados" : "Aún no hay usuarios"}
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[920px]">
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
              Usuario
            </TableHead>
            <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
              Email
            </TableHead>
            <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
              Estado
            </TableHead>
            <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
              Creado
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
          {users.map((user) => {
            const id = userId(user);
            const status = userStatus(user);
            const pending = pendingUserId === id;

            return (
              <TableRow
                className="h-[72px] hover:bg-muted/30"
                key={id || user.email || userDisplayName(user)}
              >
                <TableCell className="px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar size="default" className="bg-secondary text-primary">
                      <AvatarFallback className="bg-transparent text-xs font-bold text-inherit">
                        {userInitials(user)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      {id ? (
                        <Link
                          className="block truncate font-semibold hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                          href={localizedHref(
                            locale,
                            `/identity/users/${id}`
                          )}
                        >
                          {userDisplayName(user)}
                        </Link>
                      ) : (
                        <p className="truncate font-semibold">
                          {userDisplayName(user)}
                        </p>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="px-4 py-3 text-sm">
                  {user.email ?? "No disponible"}
                </TableCell>
                <TableCell className="px-4 py-3">
                  <IdentityStatusBadge status={String(status)} />
                </TableCell>
                <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                  {userDate(user, "created")}
                </TableCell>
                <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                  {userDate(user, "updated")}
                </TableCell>
                <TableCell className="px-4 py-3 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label="Acciones de usuario"
                      disabled={pending || !id}
                      type="button"
                      render={<Button className="size-10" size="icon" variant="outline" />}
                    >
                      <MoreHorizontal className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuItem
                        className="min-h-10 cursor-pointer gap-2 px-2"
                        onClick={() => onEdit(user)}
                      >
                        <Pencil className="size-4" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {status === "locked" ? (
                        <DropdownMenuItem
                          className="min-h-10 cursor-pointer gap-2 px-2"
                          onClick={() => {
                            if (
                              window.confirm("Esta accion desbloqueara el usuario. Continuar?")
                            ) {
                              onUnlock(user);
                            }
                          }}
                        >
                          <UnlockKeyhole className="size-4" />
                          Desbloquear
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem
                          className="min-h-10 cursor-pointer gap-2 px-2"
                          onClick={() => {
                            if (window.confirm("Esta accion bloqueara el usuario. Continuar?")) {
                              onLock(user);
                            }
                          }}
                        >
                          <LockKeyhole className="size-4" />
                          Bloquear
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        className="min-h-10 cursor-pointer gap-2 px-2"
                        onClick={() => {
                          if (window.confirm("Esta accion suspendera el usuario. Continuar?")) {
                            onStatus(user, "inactive");
                          }
                        }}
                      >
                        <UserX className="size-4" />
                        Suspender
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="min-h-10 cursor-pointer gap-2 px-2"
                        onClick={() => {
                          if (window.confirm("Esta accion activara el usuario. Continuar?")) {
                            onStatus(user, "active");
                          }
                        }}
                      >
                        <CheckCircle2 className="size-4" />
                        Activar
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="min-h-10 cursor-pointer gap-2 px-2"
                        onClick={() => {
                          if (window.confirm("Esta accion eliminara el usuario. Continuar?")) {
                            onDelete(user);
                          }
                        }}
                        variant="destructive"
                      >
                        <Trash2 className="size-4" />
                        Eliminar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
