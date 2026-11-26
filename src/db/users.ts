import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { adminAllowlist, users } from './schema.ts';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function isEmailInAllowlist(email: string): Promise<boolean> {
  const clean = normalizeEmail(email);
  if (!clean) return false;

  const envAdmins = (process.env.ADMIN_EMAIL || '')
    .split(',')
    .map((item) => normalizeEmail(item))
    .filter(Boolean);

  if (envAdmins.includes(clean)) {
    return true;
  }

  const found = await db
    .select()
    .from(adminAllowlist)
    .where(eq(adminAllowlist.email, clean))
    .limit(1);

  return found.length > 0;
}

export async function isUserAdmin(email: string): Promise<boolean> {
  return isEmailInAllowlist(email);
}

export async function getOrCreateUser(uid: string, email: string, displayName = '') {
  const cleanEmail = normalizeEmail(email);

  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    const allowlisted = await isEmailInAllowlist(cleanEmail);

    if (existing.length > 0) {
      const current = existing[0];
      const nextRole = allowlisted ? 'admin' : current.role;
      if (current.email !== cleanEmail || current.role !== nextRole || (displayName && current.displayName !== displayName)) {
        const updated = await db
          .update(users)
          .set({
            email: cleanEmail || current.email,
            displayName: displayName || current.displayName,
            role: nextRole,
          })
          .where(eq(users.uid, uid))
          .returning();
        return updated[0];
      }
      return current;
    }

    // First authenticated user becomes initial admin if no admin exists yet
    const adminCountResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.role, 'admin'));

    const hasAnyAdmin = (adminCountResult[0]?.count ?? 0) > 0;
    const assignedRole = !hasAnyAdmin || allowlisted ? 'admin' : 'visitor';

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email: cleanEmail,
        displayName,
        role: assignedRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: cleanEmail,
          displayName,
        },
      })
      .returning();

    if (assignedRole === 'admin' && cleanEmail) {
      await db
        .insert(adminAllowlist)
        .values({ email: cleanEmail, addedByEmail: 'bootstrap' })
        .onConflictDoNothing();
    }

    return inserted[0];
  } catch (error) {
    console.error('Database user synchronization failed:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}
