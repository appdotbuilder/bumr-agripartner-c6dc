
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { farmsTable, usersTable } from '../db/schema';
import { type CreateFarmInput } from '../schema';
import { createFarm } from '../handlers/create_farm';
import { eq } from 'drizzle-orm';

// Test input
const testInput: CreateFarmInput = {
  name: 'Test Farm',
  location: 'Test Location, Test City',
  gps_latitude: -1.2921,
  gps_longitude: 36.8219,
  size_hectares: 5.5,
  status: 'planning',
  current_phase: 'preparation',
  photo_url: 'https://example.com/photo.jpg',
  investment_amount: 50000,
  expected_return: 75000
};

const testInputWithNullGPS: CreateFarmInput = {
  name: 'Test Farm No GPS',
  location: 'Test Location, Test City',
  gps_latitude: null,
  gps_longitude: null,
  size_hectares: 3.0,
  status: 'active',
  current_phase: 'planting',
  photo_url: null,
  investment_amount: 25000,
  expected_return: 35000
};

describe('createFarm', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a farm with all fields', async () => {
    // Create a test user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashed_password',
        first_name: 'Test',
        last_name: 'User',
        phone: null
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    const result = await createFarm(testInput, userId);

    // Basic field validation
    expect(result.name).toEqual('Test Farm');
    expect(result.location).toEqual('Test Location, Test City');
    expect(result.gps_latitude).toEqual(-1.2921);
    expect(result.gps_longitude).toEqual(36.8219);
    expect(result.size_hectares).toEqual(5.5);
    expect(result.status).toEqual('planning');
    expect(result.current_phase).toEqual('preparation');
    expect(result.photo_url).toEqual('https://example.com/photo.jpg');
    expect(result.investment_amount).toEqual(50000);
    expect(result.expected_return).toEqual(75000);
    expect(result.user_id).toEqual(userId);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);

    // Verify numeric types
    expect(typeof result.gps_latitude).toBe('number');
    expect(typeof result.gps_longitude).toBe('number');
    expect(typeof result.size_hectares).toBe('number');
    expect(typeof result.investment_amount).toBe('number');
    expect(typeof result.expected_return).toBe('number');
  });

  it('should save farm to database', async () => {
    // Create a test user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashed_password',
        first_name: 'Test',
        last_name: 'User',
        phone: null
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    const result = await createFarm(testInput, userId);

    // Query using proper drizzle syntax
    const farms = await db.select()
      .from(farmsTable)
      .where(eq(farmsTable.id, result.id))
      .execute();

    expect(farms).toHaveLength(1);
    expect(farms[0].name).toEqual('Test Farm');
    expect(farms[0].location).toEqual('Test Location, Test City');
    expect(parseFloat(farms[0].gps_latitude!)).toEqual(-1.2921);
    expect(parseFloat(farms[0].gps_longitude!)).toEqual(36.8219);
    expect(parseFloat(farms[0].size_hectares)).toEqual(5.5);
    expect(farms[0].status).toEqual('planning');
    expect(farms[0].current_phase).toEqual('preparation');
    expect(farms[0].photo_url).toEqual('https://example.com/photo.jpg');
    expect(parseFloat(farms[0].investment_amount)).toEqual(50000);
    expect(parseFloat(farms[0].expected_return)).toEqual(75000);
    expect(farms[0].user_id).toEqual(userId);
    expect(farms[0].created_at).toBeInstanceOf(Date);
    expect(farms[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle null GPS coordinates', async () => {
    // Create a test user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashed_password',
        first_name: 'Test',
        last_name: 'User',
        phone: null
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    const result = await createFarm(testInputWithNullGPS, userId);

    // Verify null GPS coordinates are handled correctly
    expect(result.gps_latitude).toBeNull();
    expect(result.gps_longitude).toBeNull();
    expect(result.photo_url).toBeNull();
    expect(result.name).toEqual('Test Farm No GPS');
    expect(result.size_hectares).toEqual(3.0);
    expect(result.investment_amount).toEqual(25000);
    expect(result.expected_return).toEqual(35000);
  });

  it('should throw error for non-existent user_id', async () => {
    const nonExistentUserId = 99999;

    // Test should fail due to foreign key constraint
    expect(createFarm(testInput, nonExistentUserId)).rejects.toThrow(/violates foreign key constraint/i);
  });
});
