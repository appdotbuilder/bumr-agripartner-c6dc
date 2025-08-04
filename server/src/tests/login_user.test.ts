
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type LoginUserInput } from '../schema';
import { loginUser } from '../handlers/login_user';

const testUser = {
  email: 'test@example.com',
  password_hash: 'hashedpassword123',
  first_name: 'John',
  last_name: 'Doe',
  phone: '+1234567890'
};

const loginInput: LoginUserInput = {
  email: 'test@example.com',
  password: 'password123'
};

describe('loginUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should authenticate user with valid credentials', async () => {
    // Create test user first
    await db.insert(usersTable)
      .values(testUser)
      .execute();

    const result = await loginUser(loginInput);

    // Verify user profile returned
    expect(result.email).toEqual('test@example.com');
    expect(result.first_name).toEqual('John');
    expect(result.last_name).toEqual('Doe');
    expect(result.phone).toEqual('+1234567890');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    
    // Verify no sensitive data is returned
    expect((result as any).password_hash).toBeUndefined();
  });

  it('should throw error for non-existent user', async () => {
    const invalidInput: LoginUserInput = {
      email: 'nonexistent@example.com',
      password: 'password123'
    };

    await expect(loginUser(invalidInput)).rejects.toThrow(/invalid email or password/i);
  });

  it('should return user with null phone if not provided', async () => {
    // Create user without phone
    const userWithoutPhone = {
      ...testUser,
      phone: null
    };

    await db.insert(usersTable)
      .values(userWithoutPhone)
      .execute();

    const result = await loginUser(loginInput);

    expect(result.phone).toBeNull();
    expect(result.email).toEqual('test@example.com');
  });

  it('should handle case-sensitive email lookup', async () => {
    // Create test user
    await db.insert(usersTable)
      .values(testUser)
      .execute();

    // Try login with different case
    const uppercaseInput: LoginUserInput = {
      email: 'TEST@EXAMPLE.COM',
      password: 'password123'
    };

    await expect(loginUser(uppercaseInput)).rejects.toThrow(/invalid email or password/i);
  });
});
