import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { config } from "dotenv";

config({ path: ".env.test" });

const URL = process.env.SUPABASE_URL!;
const ANON = process.env.SUPABASE_ANON_KEY!;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export const admin = createClient(URL, SERVICE, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Create (idempotently) a confirmed user and return a client authed as them.
export async function userClient(email: string): Promise<{ client: SupabaseClient; userId: string }> {
  const password = "test-password-123";
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  let userId = created.data.user?.id ?? "";
  if (!userId) {
    const list = await admin.auth.admin.listUsers();
    const users = list.data.users as Array<{ id: string; email?: string | null }>;
    userId = users.find((u) => u.email === email)?.id ?? "";
  }
  const client = createClient(URL, ANON, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const signin = await client.auth.signInWithPassword({ email, password });
  if (signin.error) throw signin.error;
  return { client, userId };
}

// Seed a minimal race + class + character (owned by userId). Returns characterId.
// NOTE: `updated_at` is supplied explicitly because the Prisma `@updatedAt`
// mapping is client-side only — the DB column is NOT NULL with no default, so
// raw service-client inserts (which bypass Prisma) must provide it themselves.
export async function seedCharacter(userId: string): Promise<string> {
  const raceId = randomUUID();
  const classId = randomUUID();
  const charId = randomUUID();
  const now = new Date().toISOString();
  const ins = async (table: string, row: Record<string, unknown>) => {
    const { error } = await admin.from(table).insert(row);
    if (error) throw new Error(`seedCharacter: insert into ${table} failed: ${error.message}`);
  };
  await ins("races", { id: raceId, name: `race-${raceId}`, description: "x", updated_at: now });
  await ins("classes", { id: classId, name: `class-${classId}`, description: "x", hit_die: "d8", updated_at: now });
  await ins("characters", {
    id: charId, user_id: userId, race_id: raceId, name: "Hero", current_hp: 10, max_hp: 10, updated_at: now,
  });
  await ins("character_classes", {
    id: randomUUID(), character_id: charId, class_id: classId, class_level: 3,
  });
  return charId;
}

// Wipe mesa-domain rows between tests (FK cascade handles members).
export async function cleanMesas() {
  await admin.from("mesa_members").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await admin.from("mesas").delete().neq("id", "00000000-0000-0000-0000-000000000000");
}
