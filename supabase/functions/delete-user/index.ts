import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

// Helper to add CORS headers
function withCors(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "authorization, content-type",
    },
  });
}

serve(async (req) => {
  // Respond to preflight OPTIONS request
  if (req.method === "OPTIONS") {
    return withCors({}, 200);
  }

  try {
    // Extract JWT from Authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return withCors(
        {
          error: "Missing or invalid Authorization header",
        },
        401,
      );
    }
    const jwt = authHeader.replace("Bearer ", "");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Verify JWT and check admin role
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(jwt);
    if (userError || !user) {
      return withCors(
        {
          error: "Invalid or expired token",
        },
        401,
      );
    }
    if (!user.user_metadata || user.user_metadata.role !== "admin") {
      return withCors(
        {
          error: "Only admins can delete users",
        },
        403,
      );
    }

    const { userId } = await req.json();
    if (!userId) {
      return withCors(
        {
          error: "Missing userId",
        },
        400,
      );
    }

    const { error } = await supabase.auth.admin.deleteUser(userId);
    if (error) {
      return withCors(
        {
          error: error.message,
        },
        400,
      );
    }

    return withCors({
      success: true,
    });
  } catch (err) {
    console.error("Server error:", err);
    return withCors(
      {
        error: "Unexpected error",
      },
      500,
    );
  }
});
