export type InvitationIdentity = {
  displayName?: string | null;
  email?: string | null;
  identityType?: string | null;
};

export type Invitation = {
  acceptedAt?: string | null;
  acceptedBy?: InvitationIdentity | null;
  acceptedByIdentityId?: string | null;
  createdAt?: string;
  createdByIdentityId?: string | null;
  delivery?: "sent" | "failed";
  emailNormalized: string;
  expiresAt: string;
  id: string;
  identityIssuerHint?: string | null;
  invitedBy?: InvitationIdentity | null;
  organizationId: string;
  organizationName?: string | null;
  productCode?: string | null;
  revokedAt?: string | null;
  roleCodes?: string[];
  status: string;
  updatedAt?: string;
};

export type InvitationDetail = Invitation;

export type InvitationPage = {
  items: Invitation[];
  total: number;
  limit: number;
  offset: number;
};

export const invitationStatuses: Record<string, string> = {
  accepted: "Aceptada",
  expired: "Vencida",
  pending: "Pendiente",
  revoked: "Revocada",
};
