"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Store, Phone, User, Pencil, MapPin, Hash, ImageIcon, Upload, Trash2, LayoutGrid, Percent, MessageSquareText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input, Textarea } from "@/components/ui/field";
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
  // Logo as a data URL. undefined = unchanged, "" = cleared, string = new image.
  const [logo, setLogo] = React.useState<string | undefined>(undefined);
  const fileRef = React.useRef<HTMLInputElement>(null);

  // What to show as the current logo in the modal preview.
  const shownLogo = logo === undefined ? shop?.logoUrl ?? "" : logo;

  function onPickLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (PNG or JPG).");
      return;
    }
    if (file.size > 500_000) {
      setError("Logo must be under 500 KB. Try a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setError(null);
      setLogo(String(reader.result));
    };
    reader.readAsDataURL(file);
  }

  function openModal() {
    setError(null);
    setLogo(undefined);
    setOpen(true);
  }

  return (
    <Card>
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">Shop profile</h3>
        <Button size="sm" variant="secondary" onClick={openModal}>
          <Pencil className="size-3.5" /> Edit
        </Button>
      </div>
      <div className="border-t border-[var(--color-line)]">
        <Row
          icon={ImageIcon}
          label="Logo"
          value={
            shop?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shop.logoUrl} alt="Shop logo" className="h-8 w-auto rounded" />
            ) : (
              "—"
            )
          }
        />
        <Row icon={Store} label="Shop name" value={shop?.name ?? "—"} />
        <Row icon={Phone} label="Phone" value={shop?.phone ?? "—"} />
        <Row icon={MapPin} label="Address" value={shop?.address ?? "—"} />
        <Row icon={Hash} label="NTN / Tax no." value={shop?.ntn ?? "—"} />
        <Row icon={LayoutGrid} label="Service bays" value={shop?.bayCount ?? 3} />
        <Row icon={Percent} label="Sales tax / GST" value={shop?.taxPercent ? `${shop.taxPercent}%` : "Off"} />
        <Row icon={MessageSquareText} label="Receipt footer" value={shop?.receiptFooter ?? "Default"} />
        <Row icon={User} label="Signed in as" value="Manager" />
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
                address: String(fd.get("address") || "") || null,
                ntn: String(fd.get("ntn") || "") || null,
                logoUrl: logo, // undefined keeps existing; "" clears; string sets
                bayCount: Number(fd.get("bayCount") || 3),
                taxPercent: Number(fd.get("taxPercent") || 0),
                receiptFooter: String(fd.get("receiptFooter") || "") || null,
              });
              if (!r.ok) setError(r.error ?? "Failed");
              else { setOpen(false); router.refresh(); }
            });
          }}
        >
          {/* Logo uploader */}
          <Field label="Shop logo (shows on receipts)">
            <div className="flex items-center gap-3">
              <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-[var(--color-line)] bg-[#fafbfc]">
                {shownLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={shownLogo} alt="Logo preview" className="h-full w-full object-contain" />
                ) : (
                  <ImageIcon className="size-5 text-[var(--color-ink-faint)]" />
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                  <Upload className="size-3.5" /> Upload
                </Button>
                {shownLogo && (
                  <Button type="button" variant="secondary" size="sm" onClick={() => setLogo("")}>
                    <Trash2 className="size-3.5" /> Remove
                  </Button>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={onPickLogo}
              />
            </div>
          </Field>
          <Field label="Shop name">
            <Input name="name" defaultValue={shop?.name ?? ""} required autoFocus />
          </Field>
          <Field label="Phone">
            <Input name="phone" defaultValue={shop?.phone ?? ""} placeholder="042-111-000-333" />
          </Field>
          <Field label="Address">
            <Input name="address" defaultValue={shop?.address ?? ""} placeholder="Shop #, street, city" />
          </Field>
          <Field label="NTN / Tax number (optional)">
            <Input name="ntn" defaultValue={shop?.ntn ?? ""} placeholder="e.g. 1234567-8" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Number of service bays">
              <Input
                name="bayCount"
                type="number"
                min={1}
                max={12}
                defaultValue={String(shop?.bayCount ?? 3)}
              />
            </Field>
            <Field label="Sales tax / GST %">
              <Input
                name="taxPercent"
                type="number"
                min={0}
                max={100}
                step="0.5"
                placeholder="0"
                defaultValue={shop?.taxPercent ? String(shop.taxPercent) : ""}
              />
            </Field>
          </div>
          <Field label="Receipt footer (prints at the bottom of every receipt)">
            <Textarea
              name="receiptFooter"
              rows={2}
              maxLength={300}
              placeholder="e.g. Thank you! Parts warranty: 3 months. No returns on oil."
              defaultValue={shop?.receiptFooter ?? ""}
            />
          </Field>
          <p className="-mt-1 text-[11px] text-[var(--color-ink-faint)]">
            Set tax to 0 to hide the tax line. Leave the footer blank to show the default &ldquo;Thank you&rdquo; line.
          </p>
          {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
        </form>
      </Modal>
    </Card>
  );
}
