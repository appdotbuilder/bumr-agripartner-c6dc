
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, farmsTable } from '../db/schema';
import { getFarmById } from '../handlers/get_farm_by_id';

describe('getFarmById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return farm by ID for the correct user', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        first_name: 'John',
        last_name: 'Doe'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Create test farm
    const farmResult = await db.insert(farmsTable)
      .values({
        user_id: userId,
        name: 'Test Farm',
        location: 'Test Location',
        gps_latitude: '12.345678',
        gps_longitude: '-98.765432',
        size_hectares: '10.50',
        status: 'active',
        current_phase: 'growing',
        photo_url: 'https://example.com/photo.jpg',
        investment_amount: '50000.00',
        expected_return: '75000.00'
      })
      .returning()
      .execute();

    const farmId = farmResult[0].id;

    // Test fetching the farm
    const result = await getFarmById(farmId, userId);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(farmId);
    expect(result!.user_id).toEqual(userId);
    expect(result!.name).toEqual('Test Farm');
    expect(result!.location).toEqual('Test Location');
    expect(result!.gps_latitude).toEqual(12.345678);
    expect(result!.gps_longitude).toEqual(-98.765432);
    expect(result!.size_hectares).toEqual(10.5);
    expect(result!.status).toEqual('active');
    expect(result!.current_phase).toEqual('growing');
    expect(result!.photo_url).toEqual('https://example.com/photo.jpg');
    expect(result!.investment_amount).toEqual(50000);
    expect(result!.expected_return).toEqual(75000);
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null for non-existent farm', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        first_name: 'John',
        last_name: 'Doe'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Try to fetch non-existent farm
    const result = await getFarmById(999, userId);

    expect(result).toBeNull();
  });

  it('should return null when farm belongs to different user', async () => {
    // Create two test users
    const user1Result = await db.insert(usersTable)
      .values({
        email: 'user1@example.com',
        password_hash: 'hashedpassword',
        first_name: 'User',
        last_name: 'One'
      })
      .returning()
      .execute();

    const user2Result = await db.insert(usersTable)
      .values({
        email: 'user2@example.com',
        password_hash: 'hashedpassword',
        first_name: 'User',
        last_name: 'Two'
      })
      .returning()
      .execute();

    const user1Id = user1Result[0].id;
    const user2Id = user2Result[0].id;

    // Create farm for user1
    const farmResult = await db.insert(farmsTable)
      .values({
        user_id: user1Id,
        name: 'User1 Farm',
        location: 'Test Location',
        size_hectares: '5.00',
        status: 'planning',
        current_phase: 'preparation',
        investment_amount: '25000.00',
        expected_return: '30000.00'
      })
      .returning()
      .execute();

    const farmId = farmResult[0].id;

    // Try to fetch user1's farm as user2
    const result = await getFarmById(farmId, user2Id);

    expect(result).toBeNull();
  });

  it('should handle farms with null GPS coordinates', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        first_name: 'John',
        last_name: 'Doe'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Create farm with null GPS coordinates
    const farmResult = await db.insert(farmsTable)
      .values({
        user_id: userId,
        name: 'Farm Without GPS',
        location: 'Unknown Location',
        gps_latitude: null,
        gps_longitude: null,
        size_hectares: '8.25',
        status: 'dormant',
        current_phase: 'complete',
        photo_url: null,
        investment_amount: '40000.00',
        expected_return: '48000.00'
      })
      .returning()
      .execute();

    const farmId = farmResult[0].id;

    // Test fetching the farm
    const result = await getFarmById(farmId, userId);

    expect(result).not.toBeNull();
    expect(result!.gps_latitude).toBeNull();
    expect(result!.gps_longitude).toBeNull();
    expect(result!.photo_url).toBeNull();
    expect(result!.size_hectares).toEqual(8.25);
    expect(result!.investment_amount).toEqual(40000);
    expect(result!.expected_return).toEqual(48000);
  });
});
