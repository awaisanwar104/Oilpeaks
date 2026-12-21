"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Store, Phone, MessageSquare, User, Pencil } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input } from "@/components/ui/field";
import { pkr } from "@/lib/utils";
import type { Shop } from "@/db/schema";
import { updateShop } from "@/app/(app)/settings/actions";

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Store;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-[var(--color-line)] px-5 py-3.5 last:border-0">
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-xl bg-[var(--color-brand-50)] text-[var(--color-brand-600)]">
          <Icon className="size-[18px]" />
        </span>
        <span className="text-[13px] font-medium text-[var(--color-ink-soft)]">{label}</span>
      </div>
      <span className="text-[13px] font-medium text-[var(--color-ink)]">{value}</span>
    </div>
  );
}

export function ShopProfile({ shop }: { shop: Shop | undefined }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [pending, start] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  return (
    <Card>
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">Shop profile</h3>
        <Button size="sm" variant="secondary" onClick={() => { setError(null); setOpen(true); }}>
          <Pencil className="size-3.5" /> Edit
        </Button>
      </div>
      <div className="border-t border-[var(--color-line)]">
        <Row icon={Store} label="Shop name" value={shop?.name ?? "—"} />
        <Row icon={Phone} label="Phone" value={shop?.phone ?? "—"} />
        <Row icon={User} label="Signed in as" value="Manager" />
        <Row
          icon={MessageSquare}
          label="Messaging credits"
          value={
            <span className="inline-flex items-center gap-2">
              {pkr(shop?.messagingCredits ?? 0)}
              <Badge tone="warning">Low</Badge>
            </span>
          }
        />
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Edit shop profile"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setOpen(false)} disabled={pending}>Cancel</Button>
            <Button size="sm" type="submit" form="shop-form" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </>
        }
      >
        <form
          id="shop-form"
          className="flex flex-col gap-3"
          onSubmit={(ev) => {
            ev.preventDefault();
            const fd = new FormData(ev.currentTarget);
            start(async () => {
              const r = await updateShop({
                name: String(fd.get("name") || ""),
                phone: String(fd.get("phone") || "") || null,
              });
              if (!r.ok) setError(r.error ?? "Failed");
              else { setOpen(false); router.refresh(); }
            });
          }}
        >
          <Field label="Shop name">
            <Input name="name" defaultValue={shop?.name ?? ""} required autoFocus />
          </Field>
          <Field label="Phone">
            <Input name="phone" defaultValue={shop?.phone ?? ""} placeholder="042-111-000-333" />
          </Field>
          {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
        </form>
      </Modal>
    </Card>
  );
}
