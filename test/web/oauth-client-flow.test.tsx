import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { clientActionAvailability } from "../../apps/web/src/features/identity-access/oauth-clients/oauth-client-actions";
import {
  clientPermissions,
  OAuthClientPermissions,
} from "../../apps/web/src/features/identity-access/oauth-clients/oauth-client-permissions";
import { connectionConfiguration } from "../../apps/web/src/features/identity-access/oauth-clients/oauth-client-connection";
import {
  initialCreateState,
  buildCreatePayload,
  validateCreateState,
} from "../../apps/web/src/features/identity-access/oauth-clients/oauth-client-create-model";
import { OAuthClientForm } from "../../apps/web/src/features/identity-access/oauth-clients/oauth-client-form";
import type { IdentityOAuthClient } from "../../apps/web/src/features/identity-access/oauth-clients/types";
import type {
  OAuthApi,
  OAuthScope,
} from "../../apps/web/src/features/oauth-scopes/types";

const client: IdentityOAuthClient = {
  id: "sample-id",
  clientId: "sample",
  type: "public",
  audience: "access-api",
  grantTypes: ["authorization_code"],
  scopes: ["openid", "email", "offline_access", "access.read"],
  redirectUris: ["https://app.example/callback"],
  serviceDestinations: [
    {
      audience: "access-api",
      resource: "https://access.example",
      scopes: ["access.read"],
    },
    {
      audience: "billing-api",
      resource: "https://billing.example",
      scopes: ["billing.read"],
    },
  ],
};
const apis: OAuthApi[] = [
  {
    id: "access",
    name: "Hemia Access",
    audience: "access-api",
    resource: "https://access.example",
    scopes: ["access.read"],
    enabled: true,
  },
  {
    id: "billing",
    name: "Hemia Billing",
    audience: "billing-api",
    resource: "https://billing.example",
    scopes: ["billing.read"],
    enabled: true,
  },
];
const scopes: OAuthScope[] = [
  {
    id: "email",
    code: "email",
    kind: "protocol",
    name: "Correo electrónico",
    description: "",
    enabled: true,
  },
  {
    id: "openid",
    code: "openid",
    kind: "protocol",
    name: "Identificación",
    description: "",
    enabled: true,
  },
  ...["access.read", "billing.read"].map((code) => ({
    id: code,
    code,
    name: code,
    description: "",
    kind: "api" as const,
    enabled: true,
  })),
];

test("the selected primary service is independent from row order", () => {
  const form = {
    ...initialCreateState(),
    name: "Sample",
    clientId: "sample",
    redirectUris: "https://app.example/callback",
    primaryAudience: "access-api",
    apis: [
      { audience: "billing-api", scopes: ["billing.read"] },
      { audience: "access-api", scopes: ["access.read"] },
    ],
  };
  expect(validateCreateState(form, apis, scopes)).toEqual({});
  const payload = buildCreatePayload(form, apis);
  expect(payload.audience).toBe("access-api");
  expect(payload.scopes).toEqual(["openid", "access.read"]);
  expect(
    payload.serviceDestinations?.map((destination) => destination.audience),
  ).toEqual(["billing-api", "access-api"]);
  expect(
    validateCreateState(
      { ...form, primaryAudience: "missing-api" },
      apis,
      scopes,
    ),
  ).toHaveProperty("primaryAudience");
});

test("public and deleted clients cannot rotate secrets from either action menu", () => {
  expect(clientActionAvailability(client)).toEqual({
    rotate: false,
    status: true,
    remove: true,
  });
  expect(
    clientActionAvailability({ ...client, type: "confidential" }).rotate,
  ).toBe(true);
  expect(
    clientActionAvailability({
      ...client,
      type: "confidential",
      status: "deleted",
    }),
  ).toEqual({ rotate: false, status: false, remove: false });
});

test("user data permissions remain visible alongside multiple service destinations", () => {
  const split = clientPermissions(client, scopes);
  expect(split.protocol).toEqual(["openid", "email", "offline_access"]);
  expect(split.services[0].scopes).toEqual(["access.read"]);
  expect(split.services[1].scopes).toEqual(["billing.read"]);
  const html = renderToStaticMarkup(
    <OAuthClientPermissions
      client={client}
      apiCatalog={apis}
      scopeCatalog={scopes}
    />,
  );
  for (const text of [
    "Datos del usuario y sesión",
    "Correo electrónico",
    "offline_access",
    "Servicios autorizados",
    "Hemia Access",
    "Hemia Billing",
    "Principal",
  ])
    expect(html).toContain(text);
  expect(client.serviceDestinations?.[0].scopes).toEqual(["access.read"]);
});

test("connection configuration uses actual settings and omits credentials and tokens", () => {
  const provider = {
    issuer: "https://id.example",
    authorizationUrl: "https://login.example/authorize",
    tokenUrl: "https://tokens.example/token",
    jwksUrl: "https://keys.example/jwks",
  };
  const config = connectionConfiguration(
    {
      ...client,
      clientSecret: "never-copy-this",
      access_token: "never-copy-token",
    },
    provider,
  );
  expect(config.authorization_endpoint).toBe(provider.authorizationUrl);
  expect(config.token_endpoint).toBe(provider.tokenUrl);
  expect(config.services).toEqual(client.serviceDestinations!);
  expect(JSON.stringify(config)).not.toContain("never-copy");
  const service = connectionConfiguration(
    {
      ...client,
      type: "confidential",
      grantTypes: ["client_credentials"],
      redirectUris: [],
    },
    provider,
  );
  expect(service).not.toHaveProperty("authorization_endpoint");
  expect(service).not.toHaveProperty("redirect_uris");
});

test("editing makes the type read-only and retains technical configuration under advanced settings", () => {
  const html = renderToStaticMarkup(
    <OAuthClientForm
      client={client}
      apiCatalog={apis}
      scopeCatalog={scopes}
      mode="edit"
      cancelHref="/es/identity/oauth-clients"
      onSubmit={async () => {}}
    />,
  );
  expect(html).toContain('readOnly=""');
  expect(html).toContain("El tipo se define al crear");
  expect(html).toContain("Servicios autorizados");
  expect(html).toContain("Datos del usuario y sesión");
  expect(html.indexOf('id="grantTypes"')).toBeGreaterThan(
    html.indexOf("Configuración avanzada"),
  );
  expect(html).not.toContain("Autorizar APIs adicionales");
});
