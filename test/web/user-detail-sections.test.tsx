import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { UserDetailSections } from "../../apps/web/src/features/identity-access/users/user-detail-sections";
import {
  eventActor,
  eventTypeLabel,
  sessionState,
} from "../../apps/web/src/features/identity-access/users/user-utils";
import type {
  IdentitySession,
  IdentityUserDetails,
} from "../../apps/web/src/features/identity-access/types";

const session = (
  overrides: Partial<IdentitySession> = {},
): IdentitySession => ({
  createdAt: "2026-01-01T00:00:00.000Z",
  deviceName: "MacBook",
  expiresAt: "2099-01-01T00:00:00.000Z",
  id: "session-id",
  ipAddress: "127.0.0.1",
  isActive: true,
  revokedAt: null,
  userAgent: "Mozilla/5.0",
  ...overrides,
});

const details: IdentityUserDetails = {
  externalAccounts: [
    {
      createdAt: "2026-01-01T00:00:00.000Z",
      email: "user@hemia.cloud",
      emailVerified: true,
      id: "external-id",
      provider: "google",
      providerAccountId: "google-account-id",
    },
  ],
  sessions: [
    session(),
    session({
      expiresAt: "2000-01-01T00:00:00.000Z",
      id: "expired-session",
    }),
    session({ id: "inactive-session", isActive: false }),
    session({
      id: "revoked-session",
      revokedAt: "2026-01-02T00:00:00.000Z",
    }),
  ],
  consents: [
    {
      clientId: "console",
      clientName: "Hemia Console",
      grantedAt: "2026-01-01T00:00:00.000Z",
      id: "consent-id",
      revokedAt: null,
      scopes: ["openid", "profile"],
    },
  ],
  events: [
    {
      createdAt: "2026-01-01T00:00:00.000Z",
      id: "event-id",
      payload: { actor_client_id: "console" },
      type: "auth.login_succeeded",
    },
  ],
};

test("renders external accounts, sessions, consents and events in tabs", () => {
  const userId = "a16d988b-1dfe-4ee1-a5f9-c462af8d50ee";
  const external = renderToStaticMarkup(
    <UserDetailSections details={details} userId={userId} />,
  );
  expect(external).toContain("Google");
  expect(external).toContain("google-account-id");

  const sessions = renderToStaticMarkup(
    <UserDetailSections
      defaultTab="sessions"
      details={details}
      userId={userId}
    />,
  );
  expect(sessions).toContain("Activa");
  expect(sessions).toContain("Expirada");
  expect(sessions).toContain("Inactiva");
  expect(sessions).toContain("Revocada");

  const consents = renderToStaticMarkup(
    <UserDetailSections
      defaultTab="consents"
      details={details}
      userId={userId}
    />,
  );
  expect(consents).toContain("Hemia Console");
  expect(consents).toContain("openid");

  const events = renderToStaticMarkup(
    <UserDetailSections defaultTab="events" details={details} userId={userId} />,
  );
  expect(events).toContain("Inicio de sesión exitoso");
  expect(events).toContain("console");
});

test("classifies session state", () => {
  expect(sessionState(session())).toBe("active");
  expect(
    sessionState(session({ expiresAt: "2000-01-01T00:00:00.000Z" })),
  ).toBe("expired");
  expect(sessionState(session({ isActive: false }))).toBe("inactive");
  expect(
    sessionState(session({ revokedAt: "2026-01-02T00:00:00.000Z" })),
  ).toBe("revoked");
});

test("translates known events and extracts the actor", () => {
  expect(eventTypeLabel("user.updated")).toBe("Usuario actualizado");
  expect(eventTypeLabel("custom.event")).toBe("custom.event");
  expect(eventActor({ actor_client_id: "console" })).toBe("console");
  expect(eventActor(null)).toBeNull();
});
