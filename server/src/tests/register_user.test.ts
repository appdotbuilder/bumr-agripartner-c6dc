
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type RegisterUserInput } from '../schema';
import { registerUser } from '../handlers/register_user';
import { eq } from 'drizzle-orm';

// Test input data
const testInput: RegisterUserInput = {
  email: 'test@example.com',
  password: 'password123',
  first_name: 'John',
  last_name: 'Doe',
  phone: '+1234567890'
};

const testInputWithoutPhone: RegisterUserInput = {
  email: 'nophone@example.com',
  password: 'password456',
  first_name: 'Jane',
  last_name: 'Smith',
  phone: null
};

describe('registerUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should register a user with all fields', async () => {
    const result = await registerUser(testInput);

    // Verify returned profile structure
    expect(result.email).toBe('test@example.com');
    expect(result.first_name).toBe('John');
    expect(result.last_name).toBe('Doe');
    expect(result.phone).toBe('+1234567890');
    expect(result.id).toBeDefined();
    expect(typeof result.id).toBe('number');
    expect(result.created_at).toBeInstanceOf(Date);
    
    // Verify password is not included in profile
    expect('password' in result).toBe(false);
    expect('password_hash' in result).toBe(false);
  });

  it('should register a user without phone number', async () => {
    const result = await registerUser(testInputWithoutPhone);

    expect(result.email).toBe('nophone@example.com');
    expect(result.first_name).toBe('Jane');
    expect(result.last_name).toBe('Smith');
    expect(result.phone).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save user to database with hashed password', async () => {
    const result = await registerUser(testInput);

    // Query database to verify user was saved
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users).toHaveLength(1);
    const savedUser = users[0];
    
    expect(savedUser.email).toBe('test@example.com');
    expect(savedUser.first_name).toBe('John');
    expect(savedUser.last_name).toBe('Doe');
    expect(savedUser.phone).toBe('+1234567890');
    expect(savedUser.created_at).toBeInstanceOf(Date);
    expect(savedUser.updated_at).toBeInstanceOf(Date);
    
    // Verify password was hashed (not stored as plain text)
    expect(savedUser.password_hash).toBeDefined();
    expect(savedUser.password_hash).not.toBe('password123');
    expect(savedUser.password_hash.length).toBeGreaterThan(20); // Hashed passwords are longer
  });

  it('should verify password can be validated against hash', async () => {
    const result = await registerUser(testInput);

    // Get the stored user
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    const savedUser = users[0];
    
    // Verify password can be validated using Bun's password verification
    const isValid = await Bun.password.verify('password123', savedUser.password_hash);
    expect(isValid).toBe(true);
    
    // Verify wrong password fails
    const isInvalid = await Bun.password.verify('wrongpassword', savedUser.password_hash);
    expect(isInvalid).toBe(false);
  });

  it('should handle duplicate email registration', async () => {
    // Register first user
    await registerUser(testInput);

    // Attempt to register with same email
    const duplicateInput: RegisterUserInput = {
      ...testInput,
      first_name: 'Different',
      last_name: 'User'
    };

    // Should throw error due to unique email constraint
    expect(registerUser(duplicateInput)).rejects.toThrow();
  });

  it('should create users with incrementing IDs', async () => {
    const user1 = await registerUser(testInput);
    const user2 = await registerUser(testInputWithoutPhone);

    expect(user1.id).toBeDefined();
    expect(user2.id).toBeDefined();
    expect(user2.id).toBeGreaterThan(user1.id);
  });
});
