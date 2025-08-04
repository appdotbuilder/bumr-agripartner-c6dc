
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, farmsTable, eventsTable } from '../db/schema';
import { getFarmEvents } from '../handlers/get_farm_events';

describe('getFarmEvents', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return events for a specific farm owned by user', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        first_name: 'Test',
        last_name: 'User',
        phone: null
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
        gps_latitude: null,
        gps_longitude: null,
        size_hectares: '10.5',
        status: 'active',
        current_phase: 'growing',
        photo_url: null,
        investment_amount: '5000.00',
        expected_return: '7500.00'
      })
      .returning()
      .execute();
    const farmId = farmResult[0].id;

    // Create test events
    await db.insert(eventsTable)
      .values([
        {
          farm_id: farmId,
          title: 'Planting Event',
          description: 'Planted seeds',
          event_date: new Date('2024-01-15'),
          event_type: 'planting'
        },
        {
          farm_id: farmId,
          title: 'Watering Event',
          description: 'Watered crops',
          event_date: new Date('2024-01-20'),
          event_type: 'watering'
        }
      ])
      .execute();

    const result = await getFarmEvents(farmId, userId);

    expect(result).toHaveLength(2);
    expect(result[0].title).toBe('Planting Event');
    expect(result[0].description).toBe('Planted seeds');
    expect(result[0].event_type).toBe('planting');
    expect(result[0].farm_id).toBe(farmId);
    expect(result[0].event_date).toBeInstanceOf(Date);
    expect(result[0].created_at).toBeInstanceOf(Date);

    expect(result[1].title).toBe('Watering Event');
    expect(result[1].description).toBe('Watered crops');
    expect(result[1].event_type).toBe('watering');
    expect(result[1].farm_id).toBe(farmId);
  });

  it('should return empty array for farm with no events', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        first_name: 'Test',
        last_name: 'User',
        phone: null
      })
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Create test farm without events
    const farmResult = await db.insert(farmsTable)
      .values({
        user_id: userId,
        name: 'Empty Farm',
        location: 'Test Location',
        gps_latitude: null,
        gps_longitude: null,
        size_hectares: '5.0',
        status: 'planning',
        current_phase: 'preparation',
        photo_url: null,
        investment_amount: '2000.00',
        expected_return: '3000.00'
      })
      .returning()
      .execute();
    const farmId = farmResult[0].id;

    const result = await getFarmEvents(farmId, userId);

    expect(result).toHaveLength(0);
  });

  it('should return empty array when user does not own the farm', async () => {
    // Create first user and farm
    const user1Result = await db.insert(usersTable)
      .values({
        email: 'owner@example.com',
        password_hash: 'hashedpassword',
        first_name: 'Owner',
        last_name: 'User',
        phone: null
      })
      .returning()
      .execute();
    const ownerId = user1Result[0].id;

    // Create second user (non-owner)
    const user2Result = await db.insert(usersTable)
      .values({
        email: 'other@example.com',
        password_hash: 'hashedpassword',
        first_name: 'Other',
        last_name: 'User',
        phone: null
      })
      .returning()
      .execute();
    const otherUserId = user2Result[0].id;

    // Create farm owned by first user
    const farmResult = await db.insert(farmsTable)
      .values({
        user_id: ownerId,
        name: 'Owner Farm',
        location: 'Test Location',
        gps_latitude: null,
        gps_longitude: null,
        size_hectares: '8.0',
        status: 'active',
        current_phase: 'growing',
        photo_url: null,
        investment_amount: '4000.00',
        expected_return: '6000.00'
      })
      .returning()
      .execute();
    const farmId = farmResult[0].id;

    // Create event for the farm
    await db.insert(eventsTable)
      .values({
        farm_id: farmId,
        title: 'Private Event',
        description: 'Should not be visible',
        event_date: new Date('2024-01-10'),
        event_type: 'maintenance'
      })
      .execute();

    // Try to get events as non-owner
    const result = await getFarmEvents(farmId, otherUserId);

    expect(result).toHaveLength(0);
  });

  it('should return empty array for non-existent farm', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        first_name: 'Test',
        last_name: 'User',
        phone: null
      })
      .returning()
      .execute();
    const userId = userResult[0].id;

    const result = await getFarmEvents(999, userId);

    expect(result).toHaveLength(0);
  });
});
