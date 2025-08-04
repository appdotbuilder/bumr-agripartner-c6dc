
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, farmsTable, eventsTable, notificationsTable } from '../db/schema';
import { getDashboardSummary } from '../handlers/get_dashboard_summary';

describe('getDashboardSummary', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty dashboard for user with no data', async () => {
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

    const result = await getDashboardSummary(userId);

    expect(result.total_farms).toEqual(0);
    expect(result.total_investment).toEqual(0);
    expect(result.expected_returns).toEqual(0);
    expect(result.active_farms).toEqual(0);
    expect(result.recent_events).toEqual([]);
    expect(result.notifications).toEqual([]);
  });

  it('should return correct farm statistics', async () => {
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

    // Create test farms
    await db.insert(farmsTable)
      .values([
        {
          user_id: userId,
          name: 'Farm 1',
          location: 'Location 1',
          gps_latitude: null,
          gps_longitude: null,
          size_hectares: '10.5',
          status: 'active',
          current_phase: 'growing',
          photo_url: null,
          investment_amount: '50000.00',
          expected_return: '75000.00'
        },
        {
          user_id: userId,
          name: 'Farm 2',
          location: 'Location 2',
          gps_latitude: null,
          gps_longitude: null,
          size_hectares: '20.0',
          status: 'planning',
          current_phase: 'preparation',
          photo_url: null,
          investment_amount: '100000.00',
          expected_return: '150000.00'
        },
        {
          user_id: userId,
          name: 'Farm 3',
          location: 'Location 3',
          gps_latitude: null,
          gps_longitude: null,
          size_hectares: '15.0',
          status: 'active',
          current_phase: 'harvesting',
          photo_url: null,
          investment_amount: '75000.00',
          expected_return: '112500.00'
        }
      ])
      .execute();

    const result = await getDashboardSummary(userId);

    expect(result.total_farms).toEqual(3);
    expect(result.total_investment).toEqual(225000);
    expect(result.expected_returns).toEqual(337500);
    expect(result.active_farms).toEqual(2);
    expect(typeof result.total_investment).toBe('number');
    expect(typeof result.expected_returns).toBe('number');
  });

  it('should return recent events correctly', async () => {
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
        size_hectares: '10.0',
        status: 'active',
        current_phase: 'growing',
        photo_url: null,
        investment_amount: '50000.00',
        expected_return: '75000.00'
      })
      .returning()
      .execute();

    const farmId = farmResult[0].id;

    // Create test events with different timestamps to ensure proper ordering
    const now = new Date();
    const earlier = new Date(now.getTime() - 60000); // 1 minute earlier

    await db.insert(eventsTable)
      .values([
        {
          farm_id: farmId,
          title: 'Planting Event',
          description: 'Planted corn seeds',
          event_date: earlier,
          event_type: 'planting'
        }
      ])
      .execute();

    // Insert second event separately to ensure different created_at timestamp
    await new Promise(resolve => setTimeout(resolve, 10)); // Small delay

    await db.insert(eventsTable)
      .values([
        {
          farm_id: farmId,
          title: 'Watering Event',
          description: 'Watered the crops',
          event_date: now,
          event_type: 'watering'
        }
      ])
      .execute();

    const result = await getDashboardSummary(userId);

    expect(result.recent_events).toHaveLength(2);
    // Events are ordered by created_at DESC, so the most recently created comes first
    expect(result.recent_events[0].title).toEqual('Watering Event');
    expect(result.recent_events[0].farm_id).toEqual(farmId);
    expect(result.recent_events[0].event_type).toEqual('watering');
    expect(result.recent_events[0].created_at).toBeInstanceOf(Date);
    expect(result.recent_events[1].title).toEqual('Planting Event');
  });

  it('should return unread notifications correctly', async () => {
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

    // Create test notifications with separate inserts to ensure different timestamps
    await db.insert(notificationsTable)
      .values([
        {
          user_id: userId,
          message: 'Your farm needs attention',
          type: 'warning',
          is_read: 0
        }
      ])
      .execute();

    await db.insert(notificationsTable)
      .values([
        {
          user_id: userId,
          message: 'Harvest completed successfully',
          type: 'success',
          is_read: 1 // This should be filtered out (read notification)
        }
      ])
      .execute();

    // Small delay to ensure different timestamp
    await new Promise(resolve => setTimeout(resolve, 10));

    await db.insert(notificationsTable)
      .values([
        {
          user_id: userId,
          message: 'New event scheduled',
          type: 'info',
          is_read: 0
        }
      ])
      .execute();

    const result = await getDashboardSummary(userId);

    expect(result.notifications).toHaveLength(2);
    // Notifications are ordered by created_at DESC, so most recent unread comes first
    expect(result.notifications[0].message).toEqual('New event scheduled');
    expect(result.notifications[0].type).toEqual('info');
    expect(result.notifications[0].created_at).toBeInstanceOf(Date);
    expect(result.notifications[1].message).toEqual('Your farm needs attention');
    expect(result.notifications[1].type).toEqual('warning');
  });

  it('should only return data for the specified user', async () => {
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

    // Create farms for both users
    await db.insert(farmsTable)
      .values([
        {
          user_id: user1Id,
          name: 'User 1 Farm',
          location: 'Location 1',
          gps_latitude: null,
          gps_longitude: null,
          size_hectares: '10.0',
          status: 'active',
          current_phase: 'growing',
          photo_url: null,
          investment_amount: '50000.00',
          expected_return: '75000.00'
        },
        {
          user_id: user2Id,
          name: 'User 2 Farm',
          location: 'Location 2',
          gps_latitude: null,
          gps_longitude: null,
          size_hectares: '20.0',
          status: 'active',
          current_phase: 'harvesting',
          photo_url: null,
          investment_amount: '100000.00',
          expected_return: '150000.00'
        }
      ])
      .execute();

    const result = await getDashboardSummary(user1Id);

    expect(result.total_farms).toEqual(1);
    expect(result.total_investment).toEqual(50000);
    expect(result.expected_returns).toEqual(75000);
    expect(result.active_farms).toEqual(1);
  });
});
