import { UserDetailData } from "@/features/identity-access/users/user-detail";

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string; lang: string }>;
}) {
  const { id } = await params;
  return <UserDetailData id={id} />;
}
