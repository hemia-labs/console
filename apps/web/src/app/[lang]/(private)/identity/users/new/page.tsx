import { IdentityPageHeader } from "@/features/identity-access/components/identity-page-header";
import { UserCreateClient } from "@/features/identity-access/users/user-create-client";

export default async function NewUserPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <IdentityPageHeader
        description="Registra una cuenta en Hemia ID con sus datos básicos de acceso."
        title="Crear usuario"
      />
      <UserCreateClient locale={lang} />
    </div>
  );
}
