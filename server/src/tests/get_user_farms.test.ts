
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, farmsTable } from '../db/schema';
import { getUserFarms } from '../handlers/get_user_farms';

describe('getUserFarms', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when user has no farms', async () => {
    // Create user but no farms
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

    const result = await getUserFarms(userResult[0].id);

    expect(result).toEqual([]);
  });

  it('should return all farms for a specific user', async () => {
    // Create user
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

    // Create farms for the user
    const farmData = [
      {
        user_id: userId,
        name: 'Farm 1',
        location: 'Location 1',
        gps_latitude: '10.123456',
        gps_longitude: '20.654321',
        size_hectares: '5.50',
        status: 'active' as const,
        current_phase: 'growing' as const,
        photo_url: 'https://example.com/photo1.jpg',
        investment_amount: '15000.00',
        expected_return: '18000.00'
      },
      {
        user_id: userId,
        name: 'Farm 2',
        location: 'Location 2',
        gps_latitude: null,
        gps_longitude: null,
        size_hectares: '3.25',
        status: 'planning' as const,
        current_phase: 'preparation' as const,
        photo_url: null,
        investment_amount: '8000.00',
        expected_return: '10000.00'
      }
    ];

    await db.insert(farmsTable)
      .values(farmData)
      .execute();

    const result = await getUserFarms(userId);

    expect(result).toHaveLength(2);

    // Verify first farm
    const farm1 = result.find(f => f.name === 'Farm 1');
    expect(farm1).toBeDefined();
    expect(farm1!.user_id).toEqual(userId);
    expect(farm1!.name).toEqual('Farm 1');
    expect(farm1!.location).toEqual('Location 1');
    expect(farm1!.gps_latitude).toEqual(10.123456);
    expect(farm1!.gps_longitude).toEqual(20.654321);
    expect(farm1!.size_hectares).toEqual(5.50);
    expect(farm1!.status).toEqual('active');
    expect(farm1!.current_phase).toEqual('growing');
    expect(farm1!.photo_url).toEqual('https://example.com/photo1.jpg');
    expect(farm1!.investment_amount).toEqual(15000.00);
    expect(farm1!.expected_return).toEqual(18000.00);
    expect(farm1!.id).toBeDefined();
    expect(farm1!.created_at).toBeInstanceOf(Date);
    expect(farm1!.updated_at).toBeInstanceOf(Date);

    // Verify second farm with null GPS coordinates
    const farm2 = result.find(f => f.name === 'Farm 2');
    expect(farm2).toBeDefined();
    expect(farm2!.user_id).toEqual(userId);
    expect(farm2!.name).toEqual('Farm 2');
    expect(farm2!.gps_latitude).toBeNull();
    expect(farm2!.gps_longitude).toBeNull();
    expect(farm2!.size_hectares).toEqual(3.25);
    expect(farm2!.status).toEqual('planning');
    expect(farm2!.current_phase).toEqual('preparation');
    expect(farm2!.photo_url).toBeNull();
    expect(farm2!.investment_amount).toEqual(8000.00);
    expect(farm2!.expected_return).toEqual(10000.00);

    // Verify numeric types
    result.forEach(farm => {
      expect(typeof farm.size_hectares).toBe('number');
      expect(typeof farm.investment_amount).toBe('number');
      expect(typeof farm.expected_return).toBe('number');
      if (farm.gps_latitude !== null) {
        expect(typeof farm.gps_latitude).toBe('number');
      }
      if (farm.gps_longitude !== null) {
        expect(typeof farm.gps_longitude).toBe('number');
      }
    });
  });

  it('should not return farms belonging to other users', async () => {
    // Create two users
    const user1Result = await db.insert(usersTable)
      .values({
        email: 'user1@example.com',
        password_hash: 'hashed_password',
        first_name: 'User',
        last_name: 'One',
        phone: null
      })
      .returning()
      .execute();

    const user2Result = await db.insert(usersTable)
      .values({
        email: 'user2@example.com',
        password_hash: 'hashed_password',
        first_name: 'User',
        last_name: 'Two',
        phone: null
      })
      .returning()
      .execute();

    const user1Id = user1Result[0].id;
    const user2Id = user2Result[0].id;

    // Create farms for both users
    await db.insert(farmsTable)
      .values([
        {
          user_id: user1Id,
          name: 'User 1 Farm',
          location: 'Location 1',
          gps_latitude: null,
          gps_longitude: null,
          size_hectares: '5.00',
          status: 'active' as const,
          current_phase: 'growing' as const,
          photo_url: null,
          investment_amount: '10000.00',
          expected_return: '12000.00'
        },
        {
          user_id: user2Id,
          name: 'User 2 Farm',
          location: 'Location 2',
          gps_latitude: null,
          gps_longitude: null,
          size_hectares: '3.00',
          status: 'planning' as const,
          current_phase: 'preparation' as const,
          photo_url: null,
          investment_amount: '8000.00',
          expected_return: '9500.00'
        }
      ])
      .execute();

    // Get farms for user 1
    const user1Farms = await getUserFarms(user1Id);

    expect(user1Farms).toHaveLength(1);
    expect(user1Farms[0].name).toEqual('User 1 Farm');
    expect(user1Farms[0].user_id).toEqual(user1Id);

    // Get farms for user 2
    const user2Farms = await getUserFarms(user2Id);

    expect(user2Farms).toHaveLength(1);
    expect(user2Farms[0].name).toEqual('User 2 Farm');
    expect(user2Farms[0].user_id).toEqual(user2Id);
  });
});
