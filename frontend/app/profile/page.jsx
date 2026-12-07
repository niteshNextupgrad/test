
"use client";

import { useEffect, useState } from "react";
import { Package, Heart, MapPin } from "lucide-react";
import { toast } from "sonner";

import PageHeader from "@/components/ui/PageHeader";
import AccountSidebar from "@/components/ui/AccountSidebar";
import useAuth from "@/hooks/useAuth";
import { getprofileData } from "@/services/api";

export default function ProfilePage() {
  const { user } = useAuth();

  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch profile information
  useEffect(() => {
    const getUserInfo = async () => {
      try {
        const res = await getprofileData();

        if (res?.success) {
          setProfileData(res.data);
        }
      } catch (error) {
        console.error(error);

        toast.error(
          error?.response?.data?.message || "Failed to load profile"
        );
      } finally {
        setLoading(false);
      }
    };

    getUserInfo();
  }, []);

  // Use API user data, fallback to Zustand user data
  const profileUser = profileData?.user || user;
  const stats = profileData?.stats;

  // Dashboard statistics
  const quick = [
    {
      icon: Package,
      label: "Orders",
      value: stats?.totalOrders ?? 0,
    },
    {
      icon: Heart,
      label: "Wishlist",
      value: stats?.wishlistItems ?? 0,
    },
    {
      icon: MapPin,
      label: "Saved addresses",
      value: stats?.savedAddresses ?? 0,
    },
  ];

  // Account details
  const details = [
    ["Full name", profileUser?.name || "Not available"],
    ["Email address", profileUser?.email || "Not available"],
    [
      "Phone number",
      profileUser?.mobile || profileUser?.phone || "Not available",
    ],
    [
      "Member since",
      profileUser?.createdAt
        ? new Date(profileUser.createdAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })
        : "Not available",
    ],
  ];

  return (
    <>
      <PageHeader title="My account" crumbs={[{ label: "Account" }]} />

      <div className="container-x py-10">
        <div className="flex flex-col gap-8 md:flex-row">
          <AccountSidebar active="/profile" />

          <div className="min-w-0 flex-grow space-y-6">

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-4">
              {quick.map(({ icon: Icon, label, value }) => (
                <div key={label} className="card p-5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </span>

                  <p className="mt-4 font-display text-3xl font-semibold">
                    {loading ? "..." : value}
                  </p>

                  <p className="text-xs text-ink-mute">{label}</p>
                </div>
              ))}
            </div>

            {/* Account Details */}
            <div className="card p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-line pb-5">
                <h2 className="text-xl font-semibold">
                  Account details
                </h2>

                {/* <button className="btn-outline !px-4 !py-2">
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button> */}
              </div>

              <dl className="mt-6 grid gap-6 sm:grid-cols-2">
                {details.map(([label, value]) => (
                  <div key={label}>
                    <dt className="field-label !mb-1 !text-ink-mute">
                      {label}
                    </dt>

                    <dd className="font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

          </div>
        </div>
      </div>
    </>
  );
}
