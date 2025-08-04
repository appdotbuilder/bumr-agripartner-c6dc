
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, supportMessagesTable } from '../db/schema';
import { getUserSupportMessages } from '../handlers/get_user_support_messages';

describe('getUserSupportMessages', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return support messages for a user', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        first_name: 'John',
        last_name: 'Doe',
        phone: '+1234567890'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Create test support messages
    await db.insert(supportMessagesTable)
      .values([
        {
          user_id: userId,
          subject: 'Technical Issue',
          message: 'Having trouble with farm setup',
          status: 'open'
        },
        {
          user_id: userId,
          subject: 'Billing Question',
          message: 'Need help with payment',
          status: 'resolved'
        }
      ])
      .execute();

    const result = await getUserSupportMessages(userId);

    expect(result).toHaveLength(2);
    expect(result[0].subject).toEqual('Technical Issue');
    expect(result[0].message).toEqual('Having trouble with farm setup');
    expect(result[0].status).toEqual('open');
    expect(result[0].user_id).toEqual(userId);
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);

    expect(result[1].subject).toEqual('Billing Question');
    expect(result[1].message).toEqual('Need help with payment');
    expect(result[1].status).toEqual('resolved');
    expect(result[1].user_id).toEqual(userId);
  });

  it('should return empty array when user has no support messages', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        first_name: 'John',
        last_name: 'Doe',
        phone: null
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    const result = await getUserSupportMessages(userId);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should only return messages for the specified user', async () => {
    // Create two test users
    const user1Result = await db.insert(usersTable)
      .values({
        email: 'user1@example.com',
        password_hash: 'hashedpassword',
        first_name: 'User',
        last_name: 'One',
        phone: null
      })
      .returning()
      .execute();

    const user2Result = await db.insert(usersTable)
      .values({
        email: 'user2@example.com',
        password_hash: 'hashedpassword',
        first_name: 'User',
        last_name: 'Two',
        phone: null
      })
      .returning()
      .execute();

    const user1Id = user1Result[0].id;
    const user2Id = user2Result[0].id;

    // Create support messages for both users
    await db.insert(supportMessagesTable)
      .values([
        {
          user_id: user1Id,
          subject: 'User 1 Message',
          message: 'Message from user 1',
          status: 'open'
        },
        {
          user_id: user2Id,
          subject: 'User 2 Message',
          message: 'Message from user 2',
          status: 'open'
        }
      ])
      .execute();

    const result = await getUserSupportMessages(user1Id);

    expect(result).toHaveLength(1);
    expect(result[0].subject).toEqual('User 1 Message');
    expect(result[0].user_id).toEqual(user1Id);
  });
});
