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
      "Access-Control-Allow-Headers": "authorization, content-type"
    }
  });
}

serve(async (req) => {
  // Respond to preflight OPTIONS request
  if (req.method === "OPTIONS") {
    return withCors({}, 200);
  }

  try {
    const { userId } = await req.json();
    if (!userId) {
      return withCors({
        error: "Missing userId"
      }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { error } = await supabase.auth.admin.deleteUser(userId);
    if (error) {
      return withCors({
        error: error.message
      }, 400);
    }

    return withCors({
      success: true
    });
  } catch (err) {
    console.error("Server error:", err);
    return withCors({
      error: "Unexpected error"
    }, 500);
  }
});
