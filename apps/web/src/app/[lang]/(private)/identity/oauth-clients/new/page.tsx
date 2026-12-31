import { IdentityPageHeader } from "@/features/identity-access/components/identity-page-header";
import { OAuthClientCreateClient } from "@/features/identity-access/oauth-clients/oauth-client-create-client";
import { localizedHref } from "@/lib/nav";

export default async function NewOAuthClientPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const cancelHref = localizedHref(lang, "/identity/oauth-clients");

  return (
    <div className="space-y-6">
      <IdentityPageHeader
        description="Conecta una aplicación o servicio a Hemia. Elige cómo se conectará y qué permisos necesita."
        title="Crear cliente OAuth"
      />
      <OAuthClientCreateClient cancelHref={cancelHref} />
    </div>
  );
}
