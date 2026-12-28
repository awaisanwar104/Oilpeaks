import { connection } from "next/server";
import { getAllAnnouncements } from "@/db/admin-queries";
import { AnnouncementsManager } from "@/components/admin/announcements-manager";

export const instant = false;

export default async function AdminNotificationsPage() {
  await connection();
  const list = await getAllAnnouncements();
  return (
    <AnnouncementsManager
      announcements={list.map((a) => ({
        id: a.id,
        title: a.title,
        body: a.body,
        level: a.level,
        active: a.active,
        createdBy: a.createdBy,
        createdAt: a.createdAt.toISOString(),
      }))}
    />
  );
}
