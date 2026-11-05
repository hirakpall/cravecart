import React from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import AdminShell from "@/components/admin/AdminShell";

export const metadata = {
  title: "Admin Dashboard | CraveCart",
  description: "CraveCart Platform Administration and Operations",
};

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Redirect unauthenticated requests to the dedicated Admin Login portal
  if (!user) {
    redirect("/admin/login");
  }

  // Fetch the role strictly from profiles table using server client
  const { data: profile, error } = (await (supabase.from("profiles") as any)
    .select("id, email, full_name, role, avatar_url")
    .eq("id", user.id)
    .single()) as {
    data: {
      id: string;
      email: string;
      full_name: string | null;
      role: string;
      avatar_url: string | null;
    } | null;
    error: any;
  };

  // Redirect customers away from admin routes
  if (error || !profile || profile.role !== "admin") {
    redirect("/");
  }

  return (
    <AdminShell
      adminProfile={{
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        role: profile.role,
        avatar_url: profile.avatar_url,
      }}
    >
      {children}
    </AdminShell>
  );
}
