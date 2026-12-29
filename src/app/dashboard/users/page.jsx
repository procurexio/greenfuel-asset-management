// src/app/dashboard/users/page.jsx
"use client";

import { useState } from "react";
import { Copy, KeyRound, Pencil, Trash2, UserMinus, UserPlus } from "lucide-react";
import Modal, { ConfirmDialog } from "@/components/Modal";
import { useSession } from "@/components/SessionProvider";
import { useToast } from "@/components/Toast";
import { Alert, Badge, Button, Card, DataTable, Field, FormShell, PageHeader, Pagination, PasswordField, SearchInput } from "@/components/ui";
import { usePagedList } from "@/hooks/useApi";
import { useSubmit } from "@/hooks/useSubmit";
import { api } from "@/lib/client";

const ROLES = ["admin", "manager", "employee"];
const ROLE_TONE = { admin: "brand", manager: "issued", employee: "neutral" };
const title = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const fullName = (u) => [u.first_name, u.last_name].filter(Boolean).join(" ");

function UserForm({ user, onDone, onCancel }) {
  const session = useSession();
  const self = user?.id === session.user.id;
  const [form, setForm] = useState({
    email: "", first_name: user?.first_name ?? "", last_name: user?.last_name ?? "", department: user?.department ?? "",
    role_name: user?.role ?? "employee", status: user?.status ?? "active",
  });
  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));
  // Only administrators may create or promote administrators. The API enforces the same rule.
  const roles = session.isAdmin ? ROLES : ROLES.filter((r) => r !== "admin");

  const { submit, busy, error } = useSubmit(() => {
    const { email, status, ...shared } = form;
    return user
      ? api("/api/users/update", { method: "PUT", body: { userId: user.id, status, ...shared } })
      : api("/api/users/create", { method: "POST", body: { email, ...shared } });
  }, {
    success: (result) => (user ? "User updated" : result.tempPassword ? "User created" : `User created. The temporary password was emailed to ${form.email}.`),
    onDone: (result) => onDone(result.tempPassword && { email: form.email, password: result.tempPassword }),
  });

  return (
    <FormShell onSubmit={submit} onCancel={onCancel} error={error} busy={busy} submitLabel={user ? "Save changes" : "Create user"} icon={user ? undefined : UserPlus}>
      <div className="grid gap-x-5 gap-y-4 px-6 py-5 sm:grid-cols-2">
        {!user && <Field className="sm:col-span-2" label="Email" type="email" required maxLength={254} placeholder="name@greenfuelenergy.in" value={form.email} onChange={set("email")} />}
        <Field label="First name" maxLength={100} value={form.first_name} onChange={set("first_name")} />
        <Field label="Last name" maxLength={100} value={form.last_name} onChange={set("last_name")} />
        <Field className="sm:col-span-2" label="Department" maxLength={100} value={form.department} onChange={set("department")} />
        <Field as="select" label="Role" required disabled={self} hint={self ? "You can't change your own role." : undefined} value={form.role_name} onChange={set("role_name")}>
          {roles.map((r) => <option key={r} value={r}>{title(r)}</option>)}
        </Field>
        {user && (
          <Field as="select" label="Status" disabled={self} value={form.status} onChange={set("status")}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Field>
        )}
        {!user && <p className="text-sm text-muted sm:col-span-2">They get a temporary password and must change it when they first sign in.</p>}
      </div>
    </FormShell>
  );
}

function TempPassword({ credentials, onClose }) {
  const toast = useToast();
  const copy = async () => {
    try { await navigator.clipboard.writeText(credentials.password); toast.success("Password copied"); }
    catch { toast.error("Copying isn't available here. Show the password and copy it by hand."); }
  };
  return (
    <Modal open onClose={onClose} title="Share this password yourself">
      <div className="space-y-4">
        <Alert tone="warning">The email to {credentials.email} could not be sent. Pass the password on through a secure channel. It is shown only once.</Alert>
        <PasswordField label="Temporary password" readOnly value={credentials.password} autoComplete="off" />
        <div className="flex justify-end gap-2">
          <Button icon={Copy} onClick={copy}>Copy</Button>
          <Button variant="primary" onClick={onClose}>Done</Button>
        </div>
      </div>
    </Modal>
  );
}

export default function UsersPage() {
  const { user: me, isAdmin } = useSession();
  const toast = useToast();
  const list = usePagedList("/api/users/list");
  const [dialog, setDialog] = useState(null); // { type: "form" | "reset" | "deactivate" | "delete", user? }
  const [credentials, setCredentials] = useState(null);
  const close = () => setDialog(null);
  const target = dialog?.user;

  const removeUser = (permanent) => async () => {
    await api("/api/users/delete", { method: "DELETE", body: { userId: target.id, permanent } });
    toast.success(`${target.email} ${permanent ? "deleted" : "deactivated"}`);
    close();
  };

  const resetPassword = async () => {
    const { tempPassword } = await api("/api/auth/reset-password", { method: "POST", body: { userId: target.id } });
    if (tempPassword) setCredentials({ email: target.email, password: tempPassword });
    else toast.success(`A temporary password was emailed to ${target.email}`);
    list.reload();
    close();
  };

  const columns = [
    {
      label: "Name",
      render: (u) => (
        <div>
          <p className="font-medium">{fullName(u) || "—"}{u.id === me.id && <span className="font-normal text-muted"> (you)</span>}</p>
          <p className="text-muted">{u.email}</p>
        </div>
      ),
    },
    { label: "Role", render: (u) => <Badge tone={ROLE_TONE[u.role]}>{title(u.role)}</Badge> },
    { label: "Department", render: (u) => u.department || "—", className: "text-muted" },
    {
      label: "Status",
      render: (u) => u.status !== "active" ? <Badge tone="danger">Inactive</Badge>
        : u.must_change_password ? <Badge tone="warn">Temporary password</Badge> : <Badge tone="stock">Active</Badge>,
    },
    {
      label: "Actions",
      render: (u) => (u.role !== "admin" || isAdmin) && (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setDialog({ type: "form", user: u })}>Edit</Button>
          <Button size="sm" variant="ghost" icon={KeyRound} onClick={() => setDialog({ type: "reset", user: u })}>Reset password</Button>
          {u.id !== me.id && u.status === "active" && <Button size="sm" variant="ghost" icon={UserMinus} onClick={() => setDialog({ type: "deactivate", user: u })}>Deactivate</Button>}
          {u.id !== me.id && <Button size="sm" variant="dangerGhost" icon={Trash2} onClick={() => setDialog({ type: "delete", user: u })}>Delete</Button>}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Users" description="Who can sign in, and what their role lets them do.">
        <SearchInput label="Search users" value={list.input} onChange={list.setInput} />
        <Button variant="primary" icon={UserPlus} onClick={() => setDialog({ type: "form" })}>Add user</Button>
      </PageHeader>
      <Card flush>
        <DataTable list={list} columns={columns} empty="No users yet" />
        <Pagination list={list} />
      </Card>

      <Modal open={dialog?.type === "form"} onClose={close} title={target ? `Edit ${target.email}` : "Add user"} size="max-w-xl" form>
        <UserForm user={target} onCancel={close} onDone={(created) => { close(); if (created) setCredentials(created); }} />
      </Modal>
      <ConfirmDialog open={dialog?.type === "reset"} onClose={close} title="Reset password" confirmLabel="Reset password" busyLabel="Resetting…" icon={KeyRound} onConfirm={resetPassword}>
        <p>Give {target?.email} a new temporary password? The current one stops working and they are signed out everywhere.</p>
      </ConfirmDialog>
      <ConfirmDialog open={dialog?.type === "deactivate"} onClose={close} title="Deactivate user" confirmLabel="Deactivate" busyLabel="Deactivating…" icon={UserMinus} onConfirm={removeUser(false)}>
        <p>{target?.email} won&apos;t be able to sign in. You can activate the account again later.</p>
      </ConfirmDialog>
      <ConfirmDialog open={dialog?.type === "delete"} onClose={close} title="Delete user permanently" confirmLabel="Delete permanently" busyLabel="Deleting…" danger icon={Trash2} onConfirm={removeUser(true)}>
        <Alert>{target?.email} will be deleted. This can&apos;t be undone.</Alert>
      </ConfirmDialog>
      {credentials && <TempPassword credentials={credentials} onClose={() => setCredentials(null)} />}
    </>
  );
}
