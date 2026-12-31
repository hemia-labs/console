import type { OAuthApi, OAuthScope } from "@/features/oauth-scopes/types";
import type { OAuthServiceDestination } from "./types";

export function OAuthServiceDestinations({
  destinations,
  primaryAudience,
  apiCatalog = [],
  scopeCatalog = [],
}: {
  destinations?: OAuthServiceDestination[] | null;
  primaryAudience?: string;
  apiCatalog?: OAuthApi[];
  scopeCatalog?: OAuthScope[];
}) {
  if (!destinations?.length) return null;
  return (
    <section
      className="overflow-hidden rounded-lg border border-border bg-card shadow-sm"
      aria-labelledby="service-destinations-heading"
    >
      <h2
        className="border-b border-border px-5 py-4 text-base font-semibold"
        id="service-destinations-heading"
      >
        Servicios autorizados
      </h2>
      <ul className="divide-y divide-border">
        {destinations.map((destination) => (
          <li className="space-y-3 p-5" key={destination.audience}>
            <h3 className="text-sm font-semibold">
              {apiCatalog.find((api) => api.audience === destination.audience)
                ?.name || destination.audience}
              {destination.audience === primaryAudience && (
                <span className="ml-2 rounded bg-secondary px-2 py-1 text-xs text-primary">
                  Principal
                </span>
              )}
            </h3>
            {destination.scopes.length ? (
              <ul className="space-y-2">
                {destination.scopes.map((code) => (
                  <li className="text-sm" key={code}>
                    <span>
                      {scopeCatalog.find((scope) => scope.code === code)
                        ?.name || code}
                    </span>
                    {scopeCatalog.some(
                      (scope) => scope.code === code && scope.name !== code,
                    ) && (
                      <span className="ml-2 break-all font-mono text-xs text-muted-foreground">
                        {code}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                Sin permisos de servicio configurados.
              </p>
            )}
            <p className="break-all font-mono text-xs text-muted-foreground">
              {destination.audience}
              {destination.resource ? ` · ${destination.resource}` : ""}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
