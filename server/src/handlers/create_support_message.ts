
import { db } from '../db';
import { supportMessagesTable } from '../db/schema';
import { type CreateSupportMessageInput, type SupportMessage } from '../schema';

export async function createSupportMessage(input: CreateSupportMessageInput, userId: number): Promise<SupportMessage> {
  try {
    // Insert support message record
    const result = await db.insert(supportMessagesTable)
      .values({
        user_id: userId,
        subject: input.subject,
        message: input.message,
        status: 'open' // Default status
      })
      .returning()
      .execute();

    // Return the created support message
    const supportMessage = result[0];
    return {
      ...supportMessage,
      // All fields are already in correct format for SupportMessage type
      id: supportMessage.id,
      user_id: supportMessage.user_id,
      subject: supportMessage.subject,
      message: supportMessage.message,
      status: supportMessage.status,
      created_at: supportMessage.created_at,
      updated_at: supportMessage.updated_at
    };
  } catch (error) {
    console.error('Support message creation failed:', error);
    throw error;
  }
}
