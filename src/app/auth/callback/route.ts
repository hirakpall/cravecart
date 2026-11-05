import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase-server";
import type { EmailOtpType } from "@supabase/supabase-js";

function getSafeRedirect(target: string | null): string {
  if (!target) return "/";
  if (target.startsWith("/") && !target.startsWith("//")) {
    return target;
  }
  return "/";
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const origin = requestUrl.origin;

  const code = requestUrl.searchParams.get("code");
  const token_hash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type") as EmailOtpType | null;
  const next = getSafeRedirect(requestUrl.searchParams.get("next"));

  // Error forwarded from Supabase Auth server
  const error = requestUrl.searchParams.get("error");
  const errorCode = requestUrl.searchParams.get("error_code");
  const errorDescription = requestUrl.searchParams.get("error_description");

  if (error || errorDescription) {
    const errorMsg =
      errorDescription ||
      (errorCode === "otp_expired"
        ? "The verification or recovery link has expired. Please request a new one."
        : "Authentication link is invalid or expired.");

    if (type === "recovery") {
      return NextResponse.redirect(
        `${origin}/forgot-password?error=${encodeURIComponent(errorMsg)}`
      );
    }
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(errorMsg)}`
    );
  }

  // 1. Handle PKCE Code Exchange
  if (code) {
    try {
      const supabase = await createClient();
      const { error: exchangeError } =
        await supabase.auth.exchangeCodeForSession(code);

      if (exchangeError) {
        console.error("Auth callback exchange error:", exchangeError);
        const targetPage = type === "recovery" ? "/forgot-password" : "/login";
        return NextResponse.redirect(
          `${origin}${targetPage}?error=${encodeURIComponent(
            exchangeError.message || "Failed to verify authentication code."
          )}`
        );
      }

      // If this was a password recovery request, route to password reset page
      if (type === "recovery") {
        return NextResponse.redirect(`${origin}/reset-password`);
      }

      // Successful redirect to destination
      return NextResponse.redirect(`${origin}${next}`);
    } catch (err: unknown) {
      console.error("Auth callback exception (PKCE):", err);
      const targetPage = type === "recovery" ? "/forgot-password" : "/login";
      return NextResponse.redirect(
        `${origin}${targetPage}?error=${encodeURIComponent(
          "An unexpected error occurred during authentication."
        )}`
      );
    }
  }

  // 2. Handle Token Hash OTP Verification
  if (token_hash && type) {
    try {
      const supabase = await createClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        token_hash,
        type,
      });

      if (verifyError) {
        console.error("Auth callback verifyOtp error:", verifyError);
        const targetPage = type === "recovery" ? "/forgot-password" : "/login";
        return NextResponse.redirect(
          `${origin}${targetPage}?error=${encodeURIComponent(
            verifyError.message || "Invalid or expired token hash."
          )}`
        );
      }

      if (type === "recovery") {
        return NextResponse.redirect(`${origin}/reset-password`);
      }

      return NextResponse.redirect(`${origin}${next}`);
    } catch (err: unknown) {
      console.error("Auth callback exception (OTP):", err);
      const targetPage = type === "recovery" ? "/forgot-password" : "/login";
      return NextResponse.redirect(
        `${origin}${targetPage}?error=${encodeURIComponent(
          "An unexpected error occurred during authentication."
        )}`
      );
    }
  }

  // Fallback if neither code nor token_hash was provided
  return NextResponse.redirect(`${origin}/login`);
}
