import { MailPlus, Plus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/zuno/button";
import { IdentityPageHeader } from "@/features/identity-access/components/identity-page-header";
import type { UserListQuery } from "@/features/identity-access/types";
import { UsersData } from "@/features/identity-access/users/users-data";
import { localizedHref } from "@/lib/nav";

export default async function UsersPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<UserListQuery>;
}) {
  const { lang } = await params;
  const query = await searchParams;

  return (
    <div className="space-y-6">
      <IdentityPageHeader
        actions={
          <>
            <Button
              className="h-10"
              render={
                <Link href={localizedHref(lang, "/access/invitations/new")} />
              }
              variant="outline"
            >
              <MailPlus className="size-4" />
              Invitar usuario
            </Button>
            <Button
              className="h-10 px-4 font-semibold"
              render={<Link href={localizedHref(lang, "/identity/users/new")} />}
            >
              <Plus className="size-4" />
              Crear usuario
            </Button>
          </>
        }
        description="Administra usuarios, su estado y acceso a Hemia."
        title="Usuarios"
      />
      <UsersData locale={lang} query={query} />
    </div>
  );
}
