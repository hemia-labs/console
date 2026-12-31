import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { UserForm } from "../../apps/web/src/features/identity-access/users/user-form";
import { UsersTable } from "../../apps/web/src/features/identity-access/users/users-table";
import type { IdentityUser } from "../../apps/web/src/features/identity-access/types";

const user: IdentityUser = {
  avatarUrl: null,
  createdAt: "2026-10-27T04:45:24.192Z",
  deletedAt: null,
  email: "cristian.mendez@hemia.mx",
  firstName: "Cristian",
  id: "a16d988b-1dfe-4ee1-a5f9-c462af8d50ee",
  lastName: "Mendez",
  lastLoginAt: null,
  lockedAt: null,
  status: "active",
  updatedAt: "2026-10-29T17:31:53.127Z",
};

test("links the user name to the detail page", () => {
  const html = renderToStaticMarkup(
    <UsersTable
      locale="es"
      onDelete={() => {}}
      onEdit={() => {}}
      onLock={() => {}}
      onStatus={() => {}}
      onUnlock={() => {}}
      pendingUserId={null}
      users={[user]}
    />,
  );

  expect(html).toContain(
    'href="/es/identity/users/a16d988b-1dfe-4ee1-a5f9-c462af8d50ee"',
  );
  expect(html).toContain("Cristian Mendez");
});

test("only offers a password when creating a user", () => {
  const props = { onCancel: () => {}, onSubmit: async () => {} };
  const create = renderToStaticMarkup(<UserForm {...props} mode="create" />);
  const edit = renderToStaticMarkup(
    <UserForm {...props} mode="edit" user={user} />,
  );

  expect(create).toContain('type="password"');
  expect(edit).not.toContain('type="password"');
});
