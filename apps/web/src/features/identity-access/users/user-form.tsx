"use client";

import { Save, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/zuno/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/zuno/card";
import { Input } from "@/components/zuno/input";
import { Label } from "@/components/zuno/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/zuno/select";
import type {
  CreateUserPayload,
  IdentityUser,
  UpdateUserPayload,
  UserStatus,
} from "@/features/identity-access/types";

const statusOptions: { label: string; value: UserStatus }[] = [
  { label: "Activo", value: "active" },
  { label: "Suspendido", value: "inactive" },
  { label: "Pendiente", value: "pending" },
  { label: "Bloqueado", value: "locked" },
  { label: "Eliminado", value: "deleted" },
];

type UserFormState = CreateUserPayload & { id?: string };

function initialState(user?: IdentityUser): UserFormState {
  return {
    email: user?.email ? String(user.email) : "",
    firstName: user?.firstName ? String(user.firstName) : "",
    id: user?.id ? String(user.id) : user?.sub ? String(user.sub) : undefined,
    lastName: user?.lastName ? String(user.lastName) : "",
    password: "",
    status: (user?.status as UserStatus | undefined) ?? "active",
    username: user?.username ? String(user.username) : "",
  };
}

function FormField({
  children,
  htmlFor,
  label,
  required = false,
}: {
  children: React.ReactNode;
  htmlFor: string;
  label: string;
  required?: boolean;
}) {
  return (
    <div className="grid min-w-0 gap-2">
      <Label htmlFor={htmlFor}>
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-destructive">
            *
          </span>
        ) : null}
      </Label>
      {children}
    </div>
  );
}

export function UserForm({
  error,
  mode,
  onCancel,
  onSubmit,
  pending,
  showHeader = true,
  user,
}: {
  error?: string | null;
  mode: "create" | "edit";
  onCancel: () => void;
  onSubmit: (payload: CreateUserPayload | UpdateUserPayload) => Promise<void>;
  pending?: boolean;
  showHeader?: boolean;
  user?: IdentityUser;
}) {
  const [form, setForm] = useState<UserFormState>(() => initialState(user));

  function update<K extends keyof UserFormState>(
    key: K,
    value: UserFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit({
      email: form.email.trim(),
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      password: mode === "create" ? form.password : undefined,
      status: form.status,
      username: form.username?.trim(),
    });
  }

  return (
    <Card className="overflow-hidden rounded-lg shadow-sm">
      <form onSubmit={handleSubmit}>
        {showHeader ? (
          <CardHeader className="border-b border-border">
            <CardTitle>
              {mode === "create" ? "Crear usuario" : "Editar usuario"}
            </CardTitle>
            <CardDescription>
              {mode === "create"
                ? "Registra una cuenta con sus datos básicos de acceso."
                : "Actualiza los datos administrativos del usuario."}
            </CardDescription>
          </CardHeader>
        ) : null}

        <CardContent className={showHeader ? "pt-5" : "pt-6"}>
          <div className="grid gap-5 md:grid-cols-2">
            <FormField htmlFor="user-email" label="Email" required>
              <Input
                aria-invalid={Boolean(error && !form.email)}
                autoComplete="email"
                className="h-10 bg-card"
                id="user-email"
                maxLength={320}
                onChange={(event) => update("email", event.target.value)}
                placeholder="nombre@empresa.com"
                required
                type="email"
                value={form.email}
              />
            </FormField>

            <FormField htmlFor="user-username" label="Usuario">
              <Input
                autoComplete="username"
                className="h-10 bg-card"
                id="user-username"
                maxLength={100}
                onChange={(event) => update("username", event.target.value)}
                placeholder="usuario.ejemplo"
                value={form.username}
              />
            </FormField>

            <FormField htmlFor="user-first-name" label="Nombre" required>
              <Input
                autoComplete="given-name"
                className="h-10 bg-card"
                id="user-first-name"
                maxLength={100}
                onChange={(event) => update("firstName", event.target.value)}
                placeholder="Nombre"
                required
                value={form.firstName}
              />
            </FormField>

            <FormField htmlFor="user-last-name" label="Apellido" required>
              <Input
                autoComplete="family-name"
                className="h-10 bg-card"
                id="user-last-name"
                maxLength={100}
                onChange={(event) => update("lastName", event.target.value)}
                placeholder="Apellido"
                required
                value={form.lastName}
              />
            </FormField>

            {mode === "create" && (
              <FormField htmlFor="user-password" label="Contraseña">
                <Input
                  autoComplete="new-password"
                  className="h-10 bg-card"
                  id="user-password"
                  maxLength={255}
                  minLength={8}
                  onChange={(event) => update("password", event.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  type="password"
                  value={form.password}
                />
              </FormField>
            )}

            <FormField htmlFor="user-status" label="Estado">
              <Select
                items={statusOptions}
                onValueChange={(value) =>
                  update("status", (value ?? "active") as UserStatus)
                }
                value={form.status}
              >
                <SelectTrigger className="h-10 bg-card" id="user-status">
                  <SelectValue placeholder="Selecciona un estado" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          {error ? (
            <p
              className="mt-5 rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive"
              role="alert"
            >
              {error}
            </p>
          ) : null}
        </CardContent>

        <div className="flex flex-col-reverse gap-2 border-t border-border bg-muted/20 px-6 py-4 sm:flex-row sm:justify-end">
          <Button
            className="h-10"
            disabled={pending}
            onClick={onCancel}
            type="button"
            variant="outline"
          >
            <X className="size-4" />
            Cancelar
          </Button>
          <Button className="h-10" disabled={pending} type="submit">
            <Save className="size-4" />
            {pending
              ? mode === "create"
                ? "Creando..."
                : "Guardando..."
              : mode === "create"
                ? "Crear usuario"
                : "Guardar cambios"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
