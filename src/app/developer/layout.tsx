import React from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import DeveloperShell from "@/components/developer/DeveloperShell";
import DeveloperInitialSetupScreen from "@/components/developer/DeveloperInitialSetupScreen";
import DeveloperUnauthorizedScreen from "@/components/developer/DeveloperUnauthorizedScreen";

export const metadata = {
  title: "Developer Control Center | CraveCart",
  description: "Platform Developer Owner Administration & Access Control",
};

export default async function DeveloperLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // If unauthenticated, redirect to admin login
  if (!user) {
    redirect("/admin/login?redirect=/developer");
  }

  // 1. Check if current authenticated user is a Developer Owner via RPC
  let isOwner = false;
  try {
    const { data: isOwnerRpc } = await (supabase.rpc as any)("is_developer_owner");
    if (isOwnerRpc === true) {
      isOwner = true;
    }
  } catch (err) {
    console.warn("RPC is_developer_owner check warning:", err);
  }

  // 2. Direct query fallback for current user in developer_owners
  if (!isOwner) {
    try {
      const { data: ownerRow } = (await (supabase.from("developer_owners") as any)
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle()) as { data: { user_id: string } | null };

      if (ownerRow?.user_id === user.id) {
        isOwner = true;
      }
    } catch (err) {
      console.warn("Direct developer_owners query warning:", err);
    }
  }

  // If current user is verified Developer Owner, grant immediate access
  if (isOwner) {
    const { data: profile } = (await (supabase.from("profiles") as any)
      .select("id, email, full_name, role, avatar_url")
      .eq("id", user.id)
      .maybeSingle()) as {
      data: {
        id: string;
        email: string;
        full_name: string | null;
        role: string;
        avatar_url: string | null;
      } | null;
    };

    return (
      <DeveloperShell
        ownerProfile={{
          id: user.id,
          email: user.email || "",
          full_name: profile?.full_name || null,
          role: profile?.role || "admin",
          avatar_url: profile?.avatar_url || null,
        }}
      >
        {children}
      </DeveloperShell>
    );
  }

  // 3. Current user is not owner. Check if ANY owner exists in developer_owners
  let totalOwnersCount = 0;
  try {
    const { data: ownersData, count } = (await (
      supabase.from("developer_owners") as any
    ).select("user_id", { count: "exact" })) as {
      data: { user_id: string }[] | null;
      count: number | null;
    };

    totalOwnersCount = count ?? ownersData?.length ?? 0;
  } catch {
    totalOwnersCount = 0;
  }

  // If no owners are configured yet, present the secure Initial Setup Screen
  if (totalOwnersCount === 0) {
    return <DeveloperInitialSetupScreen currentEmail={user.email || ""} />;
  }

  // An owner exists, but the currently logged-in user is not authorized
  return <DeveloperUnauthorizedScreen userEmail={user.email || ""} />;
}
