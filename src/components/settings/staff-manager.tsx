"use client";

import * as React from "react";
import { UserPlus, Trash2, KeyRound, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input, Select } from "@/components/ui/field";
import { ROLES, ROLE_LABELS, ROLE_HINTS, type Role } from "@/lib/roles";
import {
  getStaff,
  createStaff,
  updateStaffRole,
  resetStaffPassword,
  deleteStaff,
  type StaffRow,
} from "@/app/(app)/settings/staff-actions";

export function StaffManager() {
  const [staff, setStaff] = React.useState<StaffRow[] | null>(null);
  const [pending, start] = React.useTransition();
  const [adding, setAdding] = React.useState(false);
  const [resetting, setResetting] = React.useState<StaffRow | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    getStaff().then((res) => setStaff(res.ok ? res.staff : []));
  }, []);
  React.useEffect(() => { load(); }, [load]);

  function changeRole(u: StaffRow, role: Role) {
    setError(null);
    start(async () => {
      const r = await updateStaffRole({ userId: u.id, role });
      if (!r.ok) setError(r.error);
      load();
    });
  }

  function remove(u: StaffRow) {
    if (!confirm(`Remove ${u.name}? They won't be able to sign in.`)) return;
    setError(null);
    start(async () => {
      const r = await deleteStaff(u.id);
      if (!r.ok) setError(r.error);
      load();
    });
  }

  return (
    <Card>
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <div>
          <h3 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
            <ShieldCheck className="size-4 text-[var(--color-brand-600)]" /> Staff &amp; roles
          </h3>
          <p className="mt-0.5 text-xs text-[var(--color-ink-faint)]">
            Give workers their own login. Managers see everything; cashiers and mechanics are limited.
          </p>
        </div>
        <Button size="sm" onClick={() => { setError(null); setAdding(true); }}>
          <UserPlus className="size-4" /> Add staff
        </Button>
      </div>

      {error && (
        <p className="mx-5 mb-2 rounded-lg border border-[var(--color-danger)] bg-[var(--color-danger-soft)] px-3 py-2 text-[13px] text-[var(--color-danger)]">
          {error}
        </p>
      )}

      <div className="divide-y divide-[var(--color-line)] border-t border-[var(--color-line)]">
        {staff === null ? (
          <p className="px-5 py-8 text-center text-[13px] text-[var(--color-ink-faint)]">Loading…</p>
        ) : staff.length === 0 ? (
          <p className="px-5 py-8 text-center text-[13px] text-[var(--color-ink-faint)]">No staff yet.</p>
        ) : (
          staff.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-[var(--color-ink)]">
                  {u.name}
                  {u.isYou && <span className="ml-1.5 text-[11px] font-normal text-[var(--color-ink-faint)]">(you)</span>}
                </div>
                <div className="truncate text-xs text-[var(--color-ink-faint)]">{u.email ?? "—"}</div>
              </div>
              <select
                value={u.role}
                disabled={pending || u.isYou}
                onChange={(e) => changeRole(u, e.target.value as Role)}
                title={u.isYou ? "You can't change your own role" : ROLE_HINTS[u.role]}
                className="h-9 rounded-lg border border-[var(--color-line)] bg-white px-2 text-[13px] outline-none focus:border-[var(--color-brand-300)] disabled:opacity-60"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
              <button
                onClick={() => { setError(null); setResetting(u); }}
                title="Reset password"
                className="grid size-9 place-items-center rounded-lg text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]"
              >
                <KeyRound className="size-4" />
              </button>
              <button
                onClick={() => remove(u)}
                disabled={pending || u.isYou}
                title={u.isYou ? "You can't remove yourself" : "Remove staff"}
                className="grid size-9 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] disabled:opacity-40"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))
        )}
      </div>

      {adding && (
        <AddStaffModal
          onClose={() => setAdding(false)}
          onDone={() => { setAdding(false); load(); }}
        />
      )}
      {resetting && (
        <ResetPasswordModal
          staff={resetting}
          onClose={() => setResetting(null)}
          onDone={() => setResetting(null)}
        />
      )}
    </Card>
  );
}

function AddStaffModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [role, setRole] = React.useState<Role>("cashier");

  return (
    <Modal
      open
      onClose={onClose}
      title="Add staff member"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" type="submit" form="staff-form" disabled={saving}>
            {saving ? "Saving…" : "Create login"}
          </Button>
        </>
      }
    >
      <form
        id="staff-form"
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          setSaving(true);
          setError(null);
          const r = await createStaff({
            name: String(fd.get("name") || ""),
            email: String(fd.get("email") || ""),
            password: String(fd.get("password") || ""),
            role,
          });
          setSaving(false);
          if (r.ok) onDone();
          else setError(r.error);
        }}
      >
        {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name"><Input name="name" required autoFocus placeholder="Worker name" /></Field>
          <Field label="Role">
            <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
              {ROLES.map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </Select>
          </Field>
        </div>
        <p className="-mt-1 text-[12px] text-[var(--color-ink-faint)]">{ROLE_HINTS[role]}</p>
        <Field label="Login email"><Input name="email" type="email" required placeholder="worker@shop.com" /></Field>
        <Field label="Password" hint="At least 6 characters — share it with the worker">
          <Input name="password" type="text" required minLength={6} placeholder="Set a password" />
        </Field>
      </form>
    </Modal>
  );
}

function ResetPasswordModal({
  staff,
  onClose,
  onDone,
}: {
  staff: StaffRow;
  onClose: () => void;
  onDone: () => void;
}) {
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  return (
    <Modal
      open
      onClose={onClose}
      title={`Reset password · ${staff.name}`}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" type="submit" form="reset-staff-form" disabled={saving}>
            {saving ? "Saving…" : "Set password"}
          </Button>
        </>
      }
    >
      <form
        id="reset-staff-form"
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          setSaving(true);
          setError(null);
          const r = await resetStaffPassword({ userId: staff.id, password: String(fd.get("password") || "") });
          setSaving(false);
          if (r.ok) onDone();
          else setError(r.error);
        }}
      >
        {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
        <Field label="New password" hint="At least 6 characters">
          <Input name="password" type="text" required minLength={6} autoFocus placeholder="New password" />
        </Field>
      </form>
    </Modal>
  );
}
