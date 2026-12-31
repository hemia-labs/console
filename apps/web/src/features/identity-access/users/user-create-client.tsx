"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { apiErrorMessage } from "@/features/identity-access/components/identity-api-error";
import type {
  CreateUserPayload,
  UpdateUserPayload,
} from "@/features/identity-access/types";
import { createUser } from "@/features/identity-access/users/api";
import { UserForm } from "@/features/identity-access/users/user-form";
import { localizedHref } from "@/lib/nav";

export function UserCreateClient({ locale }: { locale: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function goToUsers() {
    router.push(localizedHref(locale, "/identity/users"));
    router.refresh();
  }

  async function handleSubmit(
    payload: CreateUserPayload | UpdateUserPayload,
  ) {
    if (pending) return;
    setError(null);
    setPending(true);

    try {
      const user = await createUser(payload as CreateUserPayload);
      const id = user.id || user.sub;
      router.push(
        localizedHref(
          locale,
          id ? `/identity/users/${id}` : "/identity/users",
        ),
      );
      router.refresh();
    } catch (error) {
      setError(apiErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <UserForm
      error={error}
      mode="create"
      onCancel={goToUsers}
      onSubmit={handleSubmit}
      pending={pending}
      showHeader={false}
    />
  );
}
