import type { OAuthApi, OAuthScope } from "@/features/oauth-scopes/types";
import type { IdentityOAuthClient, OAuthServiceDestination } from "./types";
import { OAuthServiceDestinations } from "./oauth-service-destinations";

const protocolCodes = new Set([
  "openid",
  "profile",
  "email",
  "address",
  "phone",
  "offline_access",
]);
export function clientPermissions(
  client: IdentityOAuthClient,
  scopes: OAuthScope[],
) {
  const isProtocol = (code: string) =>
    protocolCodes.has(code) ||
    scopes.some((scope) => scope.code === code && scope.kind === "protocol");
  const protocol = (client.scopes ?? []).filter(isProtocol);
  const primary = (client.scopes ?? []).filter((code) => !isProtocol(code));
  const services: OAuthServiceDestination[] = (
    client.serviceDestinations ?? []
  ).map((destination) => ({ ...destination, scopes: [...destination.scopes] }));
  const base = services.find((service) => service.audience === client.audience);
  if (base) base.scopes = [...new Set([...primary, ...base.scopes])];
  else if (primary.length || client.serviceDestinations == null)
    services.unshift({
      audience: client.audience,
      resource: "",
      scopes: primary,
    });
  return { protocol, services };
}

export function OAuthClientPermissions({
  client,
  scopeCatalog = [],
  apiCatalog = [],
}: {
  client: IdentityOAuthClient;
  scopeCatalog?: OAuthScope[];
  apiCatalog?: OAuthApi[];
}) {
  const { protocol, services } = clientPermissions(client, scopeCatalog);
  return (
    <>
      {(protocol.length > 0 ||
        client.grantTypes?.includes("authorization_code")) && (
        <section
          className="rounded-lg border border-border bg-card p-5"
          aria-labelledby="user-data-heading"
        >
          <h2 id="user-data-heading" className="text-base font-semibold">
            Datos del usuario y sesión
          </h2>
          {protocol.length ? (
            <ul className="mt-3 space-y-2">
              {protocol.map((code) => (
                <li key={code} className="text-sm">
                  <span className="font-medium">
                    {scopeCatalog.find((scope) => scope.code === code)?.name ||
                      code}
                  </span>
                  <span className="ml-2 font-mono text-xs text-muted-foreground">
                    {code}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Sin permisos de datos del usuario.
            </p>
          )}
        </section>
      )}
      <OAuthServiceDestinations
        destinations={services}
        primaryAudience={client.audience}
        apiCatalog={apiCatalog}
        scopeCatalog={scopeCatalog}
      />
    </>
  );
}
