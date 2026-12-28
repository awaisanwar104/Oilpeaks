import { LogOut } from "lucide-react";
import { logout } from "@/app/(site)/auth-actions";

export function LogoutButton() {
  return (
    <form action={logout}>
      <button
        type="submit"
        className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-line)] bg-white px-4 py-2 text-sm font-semibold text-[var(--color-ink)] hover:bg-[#f7f8fa]"
      >
        <LogOut className="size-4" /> Log out
      </button>
    </form>
  );
}
