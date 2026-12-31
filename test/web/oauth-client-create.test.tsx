import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import {
  buildCreatePayload,
  initialCreateState,
  suggestClientId,
  validateCreateState,
} from "../../apps/web/src/features/identity-access/oauth-clients/oauth-client-create-model";
import { OAuthClientCreateForm } from "../../apps/web/src/features/identity-access/oauth-clients/oauth-client-create-form";
import { OAuthClientCreated } from "../../apps/web/src/features/identity-access/oauth-clients/oauth-client-created";
import type {
  OAuthApi,
  OAuthScope,
} from "../../apps/web/src/features/oauth-scopes/types";

const apis: OAuthApi[] = [
  {
    id: "identity",
    name: "Identity",
    audience: "identity-api",
    resource: "http://localhost:4000",
    scopes: ["identity.read"],
    enabled: true,
  },
  {
    id: "billing",
    name: "Billing",
    audience: "billing-api",
    resource: "http://localhost:3015",
    scopes: ["billing.read"],
    enabled: true,
  },
];
const scopes: OAuthScope[] = [
  ...["openid", "profile", "offline_access"].map((code) => ({
    id: code,
    code,
    name: code === "profile" ? "Consultar perfil" : code,
    description: "",
    kind: "protocol" as const,
    enabled: true,
  })),
  ...["identity.read", "billing.read"].map((code) => ({
    id: code,
    code,
    name: code,
    description: "",
    kind: "api" as const,
    enabled: true,
  })),
];
const base = {
  ...initialCreateState(),
  name: "Portal",
  clientId: "portal",
  redirectUris: "https://portal.example/auth/callback",
  primaryAudience: "identity-api",
  apis: [{ audience: "identity-api", scopes: ["identity.read"] }],
};

describe("OAuth creation by application usage", () => {
  test("suggests a stable ID within Identity's length limit", () => {
    expect(suggestClientId("  Aplicación de Nómina!  ")).toBe(
      "aplicacion-de-nomina",
    );
    expect(suggestClientId("a".repeat(121))).toHaveLength(120);
    expect(suggestClientId("!!!")).toBe("");
  });
  test("web login derives code flow without enabling service credentials", () => {
    expect(validateCreateState(base, apis, scopes)).toEqual({});
    expect(buildCreatePayload(base, apis)).toMatchObject({
      type: "confidential",
      status: "active",
      grantTypes: ["authorization_code"],
      responseTypes: ["code"],
      scopes: ["openid", "identity.read"],
      requiresConsent: true,
    });
    expect(buildCreatePayload(base, apis)).not.toHaveProperty(
      "serviceDestinations",
    );
  });
  test("public clients cannot inherit machine credentials or token exchange", () => {
    const payload = buildCreatePayload(
      {
        ...base,
        usage: "public",
        tokenExchange: true,
        keepSession: true,
        protocolScopes: ["profile"],
      },
      apis,
    );
    expect(payload.type).toBe("public");
    expect(payload.grantTypes).toEqual(["authorization_code", "refresh_token"]);
    expect(payload.scopes).toEqual([
      "openid",
      "profile",
      "offline_access",
      "identity.read",
    ]);
  });
  test("switching to service excludes callbacks, consent and protocol permissions", () => {
    const form = {
      ...base,
      usage: "service" as const,
      tokenExchange: true,
      keepSession: true,
      protocolScopes: ["profile"],
    };
    expect(
      validateCreateState({ ...form, redirectUris: "invalid" }, apis, []),
    ).toHaveProperty("api-0");
    expect(validateCreateState(form, apis, scopes)).toEqual({});
    expect(buildCreatePayload(form, apis)).toMatchObject({
      type: "confidential",
      grantTypes: ["client_credentials"],
      scopes: [],
      redirectUris: [],
      responseTypes: [],
      requiresConsent: false,
      serviceDestinations: [
        {
          audience: "identity-api",
          resource: "http://localhost:4000",
          scopes: ["identity.read"],
        },
      ],
    });
  });
  test("adding another API preserves primary API permissions in the service policy", () => {
    for (const usage of ["service", "web", "public"] as const) {
      const form = {
        ...base,
        usage,
        apis: [
          ...base.apis,
          { audience: "billing-api", scopes: ["billing.read"] },
        ],
      };
      expect(validateCreateState(form, apis, scopes)).toEqual({});
      expect(buildCreatePayload(form, apis).serviceDestinations).toEqual([
        {
          audience: "identity-api",
          resource: "http://localhost:4000",
          scopes: ["identity.read"],
        },
        {
          audience: "billing-api",
          resource: "http://localhost:3015",
          scopes: ["billing.read"],
        },
      ]);
    }
  });
  test("session renewal and token exchange are explicit and compatible", () => {
    const payload = buildCreatePayload(
      { ...base, tokenExchange: true, keepSession: true },
      apis,
    );
    expect(payload.grantTypes).toEqual([
      "authorization_code",
      "refresh_token",
      "urn:ietf:params:oauth:grant-type:token-exchange",
    ]);
    expect(payload.scopes).toContain("offline_access");
    expect(
      validateCreateState(
        { ...base, keepSession: true },
        apis,
        scopes.filter((scope) => scope.code !== "offline_access"),
      ),
    ).toHaveProperty("keepSession");
    expect(
      validateCreateState(
        base,
        apis,
        scopes.filter((scope) => scope.code !== "openid"),
      ),
    ).toHaveProperty("protocolScopes");
  });
  test("validates callback URLs with field errors, supports localhost and deduplicates", () => {
    for (const redirectUris of [
      "",
      "https://app.example/callback#token",
      "http://app.example/callback",
      "javascript:alert(1)",
      "https://user:password@app.example/callback",
    ])
      expect(
        validateCreateState({ ...base, redirectUris }, apis, scopes),
      ).toHaveProperty("redirectUris");
    for (const redirectUris of [
      "http://localhost:3000/auth/callback",
      "http://127.0.0.1:3000/callback",
      "http://[::1]:3000/callback",
    ])
      expect(
        validateCreateState({ ...base, redirectUris }, apis, scopes),
      ).toEqual({});
    expect(
      buildCreatePayload(
        { ...base, redirectUris: `${base.redirectUris}\n${base.redirectUris}` },
        apis,
      ).redirectUris,
    ).toEqual([base.redirectUris]);
  });
  test("rejects missing, disabled, repeated APIs and permissions belonging elsewhere", () => {
    expect(
      validateCreateState(initialCreateState(), apis, scopes),
    ).toHaveProperty("api-0");
    expect(
      validateCreateState(base, [{ ...apis[0], enabled: false }], scopes),
    ).toHaveProperty("api-0");
    expect(
      validateCreateState(
        { ...base, apis: [base.apis[0], base.apis[0]] },
        apis,
        scopes,
      ),
    ).toHaveProperty("api-1");
    expect(
      validateCreateState(
        {
          ...base,
          apis: [{ audience: "identity-api", scopes: ["billing.read"] }],
        },
        apis,
        scopes,
      ),
    ).toHaveProperty("api-0");
    expect(
      validateCreateState(
        base,
        apis,
        scopes.map((scope) => ({ ...scope, enabled: false })),
      ),
    ).toHaveProperty("api-0");
    expect(
      validateCreateState(
        { ...base, usage: "service" },
        [{ ...apis[0], resource: null }],
        scopes,
      ),
    ).toHaveProperty("api-0");
    expect(
      validateCreateState(
        {
          ...base,
          usage: "service",
          apis: [{ audience: "identity-api", scopes: [] }],
        },
        apis,
        scopes,
      ),
    ).toHaveProperty("api-0");
    expect(
      validateCreateState(
        {
          ...base,
          usage: "service",
          apis: [
            ...base.apis,
            { audience: "billing-api", scopes: ["billing.read"] },
          ],
        },
        [apis[0], { ...apis[1], resource: apis[0].resource }],
        scopes,
      ),
    ).toHaveProperty("api-1");
  });
  test("renders usage choices and human-readable scopes without status or response selectors", () => {
    const html = renderToStaticMarkup(
      <OAuthClientCreateForm
        cancelHref="/es/identity/oauth-clients"
        scopeCatalog={scopes}
        apiCatalog={apis}
        onSubmit={async () => {}}
      />,
    );
    for (const label of [
      "Web con servidor",
      "Móvil o navegador",
      "Servicio automático",
      "URLs de retorno",
      "¿A qué servicios podrá acceder?",
      "Consultar perfil",
      "Configuración avanzada",
    ])
      expect(html).toContain(label);
    expect(html).not.toContain('id="status"');
    expect(html).not.toContain('id="responseTypes"');
    const pending = renderToStaticMarkup(
      <OAuthClientCreateForm
        cancelHref="/"
        scopeCatalog={scopes}
        apiCatalog={apis}
        pending
        onSubmit={async () => {}}
      />,
    );
    expect(pending).toContain('<fieldset disabled=""');
    expect(pending).toContain('aria-disabled="true"');
  });
  test("reports a conflicting ID next to its input and offers catalog guidance", () => {
    const html = renderToStaticMarkup(
      <OAuthClientCreateForm
        cancelHref="/"
        scopeCatalog={scopes}
        apiCatalog={[]}
        error="conflict"
        errorStatus={409}
        onSubmit={async () => {}}
      />,
    );
    expect(html).toContain('id="clientId-error"');
    expect(html).toContain("Este ID ya existe");
    expect(html).toContain("No hay servicios disponibles");
  });
  test("confirms public creation without a secret and links to details", () => {
    const client = {
      id: "client-uuid",
      name: "Portal",
      clientId: "portal",
      type: "public" as const,
      audience: "identity-api",
      clientSecret: null,
    };
    const html = renderToStaticMarkup(
      <OAuthClientCreated
        client={client}
        returnHref="/es/identity/oauth-clients"
      />,
    );
    expect(html).toContain("Cliente OAuth creado");
    expect(html).toContain("no necesita un secreto");
    expect(html).toContain('href="/es/identity/oauth-clients/client-uuid"');
    expect(html).not.toContain("Copiar secreto");
    const confidential = renderToStaticMarkup(
      <OAuthClientCreated
        client={{
          ...client,
          type: "confidential",
          clientSecret: "test-only-secret",
        }}
        returnHref="/es/identity/oauth-clients"
      />,
    );
    expect(confidential).toContain("Este secreto se muestra una sola vez");
    expect(confidential).toContain("test-only-secret");
    expect(confidential).toContain("nunca en el navegador");
  });
});
