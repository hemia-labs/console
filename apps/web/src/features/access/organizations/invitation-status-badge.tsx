import { StatusBadge, type StatusBadgeTone } from "@/components/status-badge";
import { invitationStatuses } from "./invitation-types";

const statusTones: Record<string, StatusBadgeTone> = {
  accepted: "success",
  expired: "muted",
  pending: "warning",
  revoked: "danger",
};

export function InvitationStatusBadge({ status }: { status: string }) {
  return (
    <StatusBadge
      label={invitationStatuses[status] ?? status}
      tone={statusTones[status] ?? "muted"}
    />
  );
}
