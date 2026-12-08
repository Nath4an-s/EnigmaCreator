import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const ASSETS_BUCKET = "gameassets";

/** Returns the message of an unknown thrown value, or the fallback. */
export const getErrorMessage = (err: unknown, fallback: string) =>
  err instanceof Error && err.message ? err.message : fallback;

/**
 * Calls one of our Supabase Edge Functions as the signed-in user.
 * Throws with the function's own error message when it fails.
 */
export async function callEdgeFunction(
  name: string,
  body: unknown,
  fallbackError: string,
): Promise<unknown> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error("Session utilisateur invalide. Veuillez vous reconnecter.");
  }

  const response = await fetch(
    `${supabaseUrl.replace(/\/$/, "")}/functions/v1/${name}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(body),
    },
  );

  const result = await response.json();
  if (!response.ok) throw new Error(result.error || fallbackError);
  return result;
}

/** Uploads a file to the game assets bucket and returns its public URL. */
export async function uploadGameAsset(
  file: File,
  folder = "backgrounds",
): Promise<string> {
  const filePath = `${folder}/${Date.now()}_${file.name}`;
  const { error } = await supabase.storage
    .from(ASSETS_BUCKET)
    .upload(filePath, file, { cacheControl: "3600", upsert: false });
  if (error) {
    console.error("Supabase upload error:", error);
    throw new Error("Error uploading file: " + error.message);
  }
  return supabase.storage.from(ASSETS_BUCKET).getPublicUrl(filePath).data
    .publicUrl;
}
