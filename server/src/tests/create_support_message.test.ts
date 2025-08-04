
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, supportMessagesTable } from '../db/schema';
import { type CreateSupportMessageInput } from '../schema';
import { createSupportMessage } from '../handlers/create_support_message';
import { eq } from 'drizzle-orm';

// Test input for support message
const testInput: CreateSupportMessageInput = {
  subject: 'Need help with my farm',
  message: 'I am having trouble with the irrigation system on my farm. Can someone please help me?'
};

describe('createSupportMessage', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;

  beforeEach(async () => {
    // Create a test user first since support messages require a valid user_id
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashed_password',
        first_name: 'Test',
        last_name: 'User',
        phone: '+1234567890'
      })
      .returning()
      .execute();
    
    testUserId = userResult[0].id;
  });

  it('should create a support message', async () => {
    const result = await createSupportMessage(testInput, testUserId);

    // Basic field validation
    expect(result.subject).toEqual('Need help with my farm');
    expect(result.message).toEqual(testInput.message);
    expect(result.user_id).toEqual(testUserId);
    expect(result.status).toEqual('open');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save support message to database', async () => {
    const result = await createSupportMessage(testInput, testUserId);

    // Query using proper drizzle syntax
    const supportMessages = await db.select()
      .from(supportMessagesTable)
      .where(eq(supportMessagesTable.id, result.id))
      .execute();

    expect(supportMessages).toHaveLength(1);
    expect(supportMessages[0].subject).toEqual('Need help with my farm');
    expect(supportMessages[0].message).toEqual(testInput.message);
    expect(supportMessages[0].user_id).toEqual(testUserId);
    expect(supportMessages[0].status).toEqual('open');
    expect(supportMessages[0].created_at).toBeInstanceOf(Date);
    expect(supportMessages[0].updated_at).toBeInstanceOf(Date);
  });

  it('should default status to open', async () => {
    const result = await createSupportMessage(testInput, testUserId);

    expect(result.status).toEqual('open');

    // Verify in database as well
    const supportMessages = await db.select()
      .from(supportMessagesTable)
      .where(eq(supportMessagesTable.id, result.id))
      .execute();

    expect(supportMessages[0].status).toEqual('open');
  });

  it('should handle different message content', async () => {
    const differentInput: CreateSupportMessageInput = {
      subject: 'Payment Issue',
      message: 'I was charged twice for the same transaction. Please investigate and refund the duplicate charge.'
    };

    const result = await createSupportMessage(differentInput, testUserId);

    expect(result.subject).toEqual('Payment Issue');
    expect(result.message).toEqual(differentInput.message);
    expect(result.user_id).toEqual(testUserId);
    expect(result.status).toEqual('open');
  });

  it('should create multiple support messages for same user', async () => {
    // Create first message
    const firstResult = await createSupportMessage(testInput, testUserId);
    
    // Create second message
    const secondInput: CreateSupportMessageInput = {
      subject: 'Another question',
      message: 'This is a different support request from the same user.'
    };
    const secondResult = await createSupportMessage(secondInput, testUserId);

    // Both should be created successfully
    expect(firstResult.id).not.toEqual(secondResult.id);
    expect(firstResult.user_id).toEqual(testUserId);
    expect(secondResult.user_id).toEqual(testUserId);

    // Verify in database
    const allMessages = await db.select()
      .from(supportMessagesTable)
      .where(eq(supportMessagesTable.user_id, testUserId))
      .execute();

    expect(allMessages).toHaveLength(2);
  });
});
