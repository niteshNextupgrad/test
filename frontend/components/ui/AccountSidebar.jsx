
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Package, MapPin, LogOut, Heart, Bell, Tag } from "lucide-react";
import { toast } from "sonner";
import { userLogout } from "@/services/api";
import useAuth from "@/hooks/useAuth";

const links = [
  { href: "/profile", label: "Account details", icon: User },
  { href: "/profile/orders", label: "My orders", icon: Package },
  { href: "/profile/addresses", label: "Addresses", icon: MapPin },
  { href: "/profile/wishlist", label: "Wishlist", icon: Heart },
  { href: "/profile/notifications", label: "Notifications", icon: Bell },
  // { href: "/profile/price-alerts", label: "Price alerts", icon: Tag },
];

export default function AccountSidebar({ active }) {
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    try {
      const res = await userLogout();

      if (res?.success) {
        logout();

        toast.success(res?.message || "Logged out successfully");

        router.replace("/login");
      } else {
        toast.error(res?.message || "Logout failed. Please try again.");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Logout failed. Please try again."
      );
    }
  };

  const confirmLogout = () => {
    toast("Are you sure you want to log out?", {
      duration: Infinity, //can use like - 2000 (2seconds),..
      action: {
        label: "Confirm",
        onClick: handleLogout,
      },
      cancel: {
        label: "Cancel",
        onClick: () => { },
      },
    });
  };

  return (
    <aside className="w-full flex-shrink-0 md:w-72 md:self-start md:sticky md:top-40">
      <div className="card p-5 shadow-sm md:rounded-3xl">
        <div className="flex items-center gap-3 border-b border-line pb-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 font-display text-lg font-semibold text-white">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div className="min-w-0">
            <p className="truncate font-semibold">
              {user?.name || "User"}
            </p>
            <p className="truncate text-xs text-ink-mute">
              {user?.email || ""}
            </p>
          </div>
        </div>

        <nav className="mt-3 flex flex-col gap-1">
          {links.map(({ href, label, icon: Icon }) => {
            const isActive = active === href;

            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-ink-soft hover:bg-sand hover:text-ink"
                  }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </Link>
            );
          })}

          <button
            onClick={confirmLogout}
            className="mt-2 flex items-center gap-3 rounded-xl border-t border-line px-3.5 py-2.5 pt-4 text-left text-sm font-medium text-red-600 transition hover:text-red-700"
          >
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </nav>
      </div>
    </aside>
  );
}
