
import { db } from '../db';
import { supportMessagesTable } from '../db/schema';
import { type SupportMessage } from '../schema';
import { eq } from 'drizzle-orm';

export async function getUserSupportMessages(userId: number): Promise<SupportMessage[]> {
  try {
    const results = await db.select()
      .from(supportMessagesTable)
      .where(eq(supportMessagesTable.user_id, userId))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch user support messages:', error);
    throw error;
  }
}
