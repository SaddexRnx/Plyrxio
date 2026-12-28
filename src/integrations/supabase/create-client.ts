import { createClient as connect } from "@supabase/supabase-js";

/** The database area this app lives in. Several apps can share one project. */
export const DB_SCHEMA = (import.meta.env.VITE_SUPABASE_SCHEMA || "public") as "public";

/** Same as Supabase's own createClient, but always in this app's area. */
export const createClient = ((url: string, key: string, options?: object) =>
  connect(url, key, { ...options, db: { schema: DB_SCHEMA } })) as unknown as typeof connect;
