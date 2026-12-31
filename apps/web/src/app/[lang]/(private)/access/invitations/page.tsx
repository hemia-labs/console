import { Plus } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/zuno/button";
import { InvitationsClient } from "@/features/access/organizations/invitations-client";
import { localizedHref } from "@/lib/nav";

export default async function InvitationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ page?: string; organization?: string }>;
}) {
  const { lang } = await params;
  const query = await searchParams;
  const number = Number(query.page);
  const page =
    Number.isSafeInteger(number) && number > 0 && number <= 1000000 ? number : 1;
  const organizationId = query.organization;
  const newHref = `${localizedHref(lang, "/access/invitations/new")}${
    organizationId ? `?organization=${encodeURIComponent(organizationId)}` : ""
  }`;

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <Button
            className="h-10 px-4 font-semibold"
            render={<Link href={newHref} />}
          >
            <Plus className="size-4" />
            Nueva invitación
          </Button>
        }
        description="Consulta las invitaciones de tus organizaciones y administra su estado."
        title="Invitaciones"
      />
      <InvitationsClient
        key={`${organizationId ?? "all"}:${page}`}
        locale={lang}
        page={page}
        organizationId={organizationId}
        showCreate={false}
      />
    </div>
  );
}
