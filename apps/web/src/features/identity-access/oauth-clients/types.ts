export const oauthClientStatuses = ["active", "suspended", "deleted"] as const;
export const oauthClientTypes = ["public", "confidential"] as const;

export type OAuthClientStatus = (typeof oauthClientStatuses)[number];
export type OAuthClientType = (typeof oauthClientTypes)[number];

export type OAuthServiceDestination = {
  resource: string;
  audience: string;
  scopes: string[];
};

export type IdentityOAuthClient = {
  name?: string | null;
  description?: string | null;
  serviceDestinations?: OAuthServiceDestination[] | null;
  audience: string;
  clientId: string;
  createdAt?: string | null;
  deletedAt?: string | null;
  grantTypes?: string[];
  id: string;
  redirectUris?: string[];
  requiresConsent?: boolean;
  responseTypes?: string[];
  scopes?: string[];
  status?: OAuthClientStatus;
  type: OAuthClientType;
  updatedAt?: string | null;
  [key: string]: unknown;
};

export type OAuthClientListQuery = {
  search?: string;
  status?: OAuthClientStatus | "";
};

export type OAuthClientListField =
  "redirectUris" | "scopes" | "grantTypes" | "responseTypes";

export type CreateOAuthClientPayload = {
  name?: string;
  description?: string;
  serviceDestinations?: OAuthServiceDestination[] | null;
  audience: string;
  clientId: string;
  grantTypes?: string[];
  redirectUris?: string[];
  requiresConsent?: boolean;
  responseTypes?: string[];
  scopes?: string[];
  status?: OAuthClientStatus;
  type: OAuthClientType;
};

export type UpdateOAuthClientPayload = Partial<CreateOAuthClientPayload>;

export type OAuthClientSecretResult = IdentityOAuthClient & {
  clientSecret?: string | null;
};

export type OneTimeOAuthSecret = {
  audience?: string;
  clientId?: string;
  clientSecret: string;
  status?: OAuthClientStatus;
  title: string;
  type?: OAuthClientType;
};

export function compactPayload<T extends Record<string, unknown>>(
  payload: T,
): Partial<T> {
  return Object.fromEntries(
    Object.entries(payload).filter(
      ([, value]) => value !== "" && value !== undefined,
    ),
  ) as Partial<T>;
}

export type OAuthConnectionSettings = {
  issuer: string;
  authorizationUrl: string;
  tokenUrl: string;
  jwksUrl: string;
};
