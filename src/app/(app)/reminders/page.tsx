import { connection } from "next/server";
import { getServiceReminders, getShop } from "@/db/queries";
import { RemindersManager } from "@/components/reminders/reminders-manager";

export const instant = false;

export default async function RemindersPage() {
  await connection();
  const [rows, shop] = await Promise.all([getServiceReminders(), getShop()]);

  return (
    <RemindersManager
      shopName={shop?.name ?? "Oilpeaks"}
      reminders={rows.map((r) => ({
        vid: r.vid,
        plate: r.plate,
        make: r.make,
        model: r.model,
        oilGrade: r.oilGrade,
        mileage: r.mileage,
        lastServiceAt: r.lastServiceAt ? (r.lastServiceAt as Date).toISOString() : null,
        nextServiceAt: r.nextServiceAt ? (r.nextServiceAt as Date).toISOString() : null,
        cid: r.cid,
        customer: r.customer,
        mobile: r.mobile,
      }))}
    />
  );
}
