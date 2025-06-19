import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

// CORS helper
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
  if (req.method === "OPTIONS") {
    return withCors({}, 200); // Réponse CORS préliminaire
  }
  try {
    const { userId, newEmail } = await req.json();
    if (!userId || !newEmail) {
      return withCors({
        error: "Missing userId or newEmail"
      }, 400);
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );
    const { error } = await supabase.auth.admin.updateUserById(userId, {
      email: newEmail
    });
    if (error) {
      return withCors({
        error: error.message
      }, 400);
    }
    return withCors({
      success: true
    });
  } catch (err) {
    console.error("Unexpected error:", err);
    return withCors({
      error: "Unexpected error occurred"
    }, 500);
  }
});
