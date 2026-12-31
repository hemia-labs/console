"use client";

import { Filter, RefreshCw } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";

import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/zuno/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/zuno/dropdown-menu";
import { SearchInput } from "@/components/zuno/search-input";
import { apiErrorMessage } from "@/features/identity-access/components/identity-api-error";
import type {
  IdentityUser,
  UpdateUserPayload,
  UserStatus,
} from "@/features/identity-access/types";
import { userStatuses } from "@/features/identity-access/types";
import {
  deleteUser,
  lockUser,
  unlockUser,
  updateUser,
  updateUserStatus,
} from "@/features/identity-access/users/api";
import { UserForm } from "@/features/identity-access/users/user-form";
import { userId } from "@/features/identity-access/users/user-utils";
import { UsersTable } from "@/features/identity-access/users/users-table";

const statusLabels: Record<UserStatus, string> = {
  active: "Activo",
  inactive: "Suspendido",
  pending: "Pendiente",
  deleted: "Eliminado",
  locked: "Bloqueado",
};

type FormState = { mode: "edit"; user: IdentityUser } | null;

export function UsersClient({
  initialError,
  locale,
  onRefresh,
  users,
}: {
  initialError?: string | null;
  locale: string;
  onRefresh: () => void;
  users: IdentityUser[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [form, setForm] = useState<FormState>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formPending, setFormPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(
    initialError ?? null
  );
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isFiltered = Boolean(search.trim() || status);

  function applyFilters(nextSearch = search, nextStatus = status) {
    const params = new URLSearchParams(searchParams.toString());

    if (nextSearch.trim()) {
      params.set("search", nextSearch.trim());
    } else {
      params.delete("search");
    }

    if (nextStatus) {
      params.set("status", nextStatus);
    } else {
      params.delete("status");
    }

    params.delete("page");

    startTransition(() => {
      router.push(`?${params.toString()}`);
      router.refresh();
    });
  }

  function clearFilters() {
    setSearch("");
    setStatus("");
    applyFilters("", "");
  }

  function refresh() {
    startTransition(() => {
      setActionError(null);
      onRefresh();
    });
  }

  async function runAction(user: IdentityUser, action: () => Promise<unknown>) {
    const id = userId(user);
    setPendingUserId(id);
    setActionError(null);

    try {
      await action();
      refresh();
    } catch (error) {
      setActionError(apiErrorMessage(error));
    } finally {
      setPendingUserId(null);
    }
  }

  async function handleSubmit(payload: UpdateUserPayload) {
    if (!form) return;
    setFormError(null);
    setFormPending(true);

    try {
      await updateUser(userId(form.user), payload);
      setForm(null);
      refresh();
    } catch (error) {
      setFormError(apiErrorMessage(error));
    } finally {
      setFormPending(false);
    }
  }

  return (
    <div className="space-y-5">
      {form ? (
        <UserForm
          error={formError}
          mode={form.mode}
          onCancel={() => {
            setForm(null);
            setFormError(null);
          }}
          onSubmit={handleSubmit}
          pending={formPending || isPending}
          user={form.user}
        />
      ) : null}

      <section
        aria-label="Usuarios"
        className="overflow-hidden rounded-lg border border-border bg-card shadow-sm"
      >
        <div className="flex flex-col gap-3 p-5 lg:flex-row lg:items-center lg:justify-between">
          <span aria-live="polite" className="text-sm text-muted-foreground">
            {users.length} {users.length === 1 ? "usuario" : "usuarios"}
          </span>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="w-full sm:w-72">
              <SearchInput
                aria-label="Buscar usuarios"
                className="h-10 bg-card"
                onChange={(event) => setSearch(event.target.value)}
                onClear={() => {
                  setSearch("");
                  applyFilters("", status);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    applyFilters();
                  }
                }}
                placeholder="Buscar por nombre o email"
                value={search}
              />
            </div>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Filtrar por estado"
                  disabled={isPending}
                  render={
                    <Button
                      className="h-10 flex-1 px-4 font-semibold sm:flex-none"
                      variant="outline"
                    />
                  }
                  type="button"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Filter className="size-4 text-muted-foreground" />
                    <span className="truncate">
                      {status
                        ? statusLabels[status as UserStatus]
                        : "Todos los estados"}
                    </span>
                  </span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuRadioGroup
                    aria-label="Estado del usuario"
                    onValueChange={(value) => {
                      setStatus(value);
                      applyFilters(search, value);
                    }}
                    value={status}
                  >
                    <DropdownMenuRadioItem
                      className="min-h-10 cursor-pointer px-2"
                      value=""
                    >
                      Todos los estados
                    </DropdownMenuRadioItem>
                    {userStatuses.map((item) => (
                      <DropdownMenuRadioItem
                        className="min-h-10 cursor-pointer px-2"
                        key={item}
                        value={item}
                      >
                        {statusLabels[item]}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                aria-label="Recargar usuarios"
                className="size-10"
                disabled={isPending || pendingUserId !== null}
                onClick={refresh}
                size="icon"
                variant="ghost"
              >
                <RefreshCw className="size-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="border-t border-border">
          {actionError ? (
            <ErrorState
              actionLabel="Reintentar"
              className="min-h-64 rounded-none border-0 shadow-none"
              error={new Error(actionError)}
              onRetry={refresh}
              title="No se pudo cargar usuarios"
            />
          ) : null}

          {!actionError ? (
            <UsersTable
              isFiltered={isFiltered}
              locale={locale}
              onClearFilters={clearFilters}
              onDelete={(user) => runAction(user, () => deleteUser(userId(user)))}
              onEdit={(user) => {
                setForm({ mode: "edit", user });
                setFormError(null);
              }}
              onLock={(user) => runAction(user, () => lockUser(userId(user)))}
              onStatus={(user, nextStatus: UserStatus) =>
                runAction(user, () => updateUserStatus(userId(user), nextStatus))
              }
              onUnlock={(user) =>
                runAction(user, () => unlockUser(userId(user)))
              }
              pendingUserId={pendingUserId}
              users={users}
            />
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4 text-sm text-muted-foreground">
          <span aria-live="polite">
            {status ? statusLabels[status as UserStatus] : "Todos los estados"}
          </span>
          {isFiltered ? (
            <Button className="h-10" onClick={clearFilters} variant="ghost">
              Limpiar filtros
            </Button>
          ) : null}
        </div>
      </section>
    </div>
  );
}
