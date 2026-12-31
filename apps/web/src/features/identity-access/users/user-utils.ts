import type {
  IdentitySession,
  IdentityUser,
  UserStatus,
} from "@/features/identity-access/types";

export function userId(user: IdentityUser) {
  return user.id;
}

export function userDisplayName(user: IdentityUser) {
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return user.displayName ?? user.name ?? (fullName || user.email) ?? "Usuario sin nombre";
}

export function userInitials(user: IdentityUser) {
  const source = userDisplayName(user);
  const parts = source.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}

export function userStatus(user: IdentityUser): UserStatus | string {
  if (user.status) {
    return user.status;
  }

  return user.lockedAt ? "locked" : "active";
}

export function formatUserDate(value?: null | string) {
  if (!value) {
    return "No disponible";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function userDate(user: IdentityUser, key: "created" | "updated") {
  return formatUserDate(key === "created" ? user.createdAt : user.updatedAt);
}

export type SessionState = "active" | "expired" | "inactive" | "revoked";

const sessionStateLabels: Record<SessionState, string> = {
  active: "Activa",
  expired: "Expirada",
  inactive: "Inactiva",
  revoked: "Revocada",
};

export function sessionState(session: IdentitySession): SessionState {
  if (session.revokedAt) {
    return "revoked";
  }

  if (!session.isActive) {
    return "inactive";
  }

  const expiresAt = new Date(session.expiresAt).getTime();
  if (!Number.isNaN(expiresAt) && expiresAt <= Date.now()) {
    return "expired";
  }

  return "active";
}

export function sessionStateLabel(session: IdentitySession) {
  return sessionStateLabels[sessionState(session)];
}

const eventLabels: Record<string, string> = {
  "auth.login_failed": "Inicio de sesión fallido",
  "auth.login_succeeded": "Inicio de sesión exitoso",
  "auth.session_revoked": "Sesión revocada",
  "auth.token_issued": "Token emitido",
  "user.created": "Usuario creado",
  "user.deleted": "Usuario eliminado",
  "user.suspended": "Usuario suspendido",
  "user.updated": "Usuario actualizado",
};

export function eventTypeLabel(type: string) {
  return eventLabels[type] ?? type;
}

export function externalProviderLabel(provider: string) {
  return provider === "google"
    ? "Google"
    : provider.charAt(0).toUpperCase() + provider.slice(1);
}

export function eventActor(payload: Record<string, unknown> | null) {
  const actor = payload?.actor_client_id;
  return typeof actor === "string" ? actor : null;
}
