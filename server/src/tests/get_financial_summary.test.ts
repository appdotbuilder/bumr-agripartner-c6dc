
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, farmsTable } from '../db/schema';
import { getFinancialSummary } from '../handlers/get_financial_summary';

describe('getFinancialSummary', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty summary for user with no farms', async () => {
    // Create user first
    const users = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashed_password',
        first_name: 'Test',
        last_name: 'User',
        phone: null
      })
      .returning()
      .execute();

    const userId = users[0].id;

    const result = await getFinancialSummary(userId);

    expect(result.total_investment).toEqual(0);
    expect(result.expected_returns).toEqual(0);
    expect(result.current_value).toEqual(0);
    expect(result.roi_percentage).toEqual(0);
    expect(result.farms_by_status).toHaveLength(0);
  });

  it('should calculate financial summary for user with single farm', async () => {
    // Create user
    const users = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashed_password',
        first_name: 'Test',
        last_name: 'User',
        phone: null
      })
      .returning()
      .execute();

    const userId = users[0].id;

    // Create farm
    await db.insert(farmsTable)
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
        investment_amount: '50000.00',
        expected_return: '75000.00'
      })
      .execute();

    const result = await getFinancialSummary(userId);

    expect(result.total_investment).toEqual(50000);
    expect(result.expected_returns).toEqual(75000);
    expect(result.current_value).toEqual(75000);
    expect(result.roi_percentage).toEqual(50); // (75000 - 50000) / 50000 * 100 = 50%
    expect(result.farms_by_status).toHaveLength(1);
    expect(result.farms_by_status[0].status).toEqual('active');
    expect(result.farms_by_status[0].count).toEqual(1);
    expect(result.farms_by_status[0].total_investment).toEqual(50000);
  });

  it('should calculate financial summary for user with multiple farms', async () => {
    // Create user
    const users = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashed_password',
        first_name: 'Test',
        last_name: 'User',
        phone: null
      })
      .returning()
      .execute();

    const userId = users[0].id;

    // Create multiple farms with different statuses
    await db.insert(farmsTable)
      .values([
        {
          user_id: userId,
          name: 'Active Farm 1',
          location: 'Location 1',
          gps_latitude: null,
          gps_longitude: null,
          size_hectares: '10.0',
          status: 'active',
          current_phase: 'growing',
          photo_url: null,
          investment_amount: '30000.00',
          expected_return: '45000.00'
        },
        {
          user_id: userId,
          name: 'Active Farm 2',
          location: 'Location 2',
          gps_latitude: null,
          gps_longitude: null,
          size_hectares: '15.0',
          status: 'active',
          current_phase: 'planting',
          photo_url: null,
          investment_amount: '20000.00',
          expected_return: '30000.00'
        },
        {
          user_id: userId,
          name: 'Planning Farm',
          location: 'Location 3',
          gps_latitude: null,
          gps_longitude: null,
          size_hectares: '8.0',
          status: 'planning',
          current_phase: 'preparation',
          photo_url: null,
          investment_amount: '15000.00',
          expected_return: '22500.00'
        }
      ])
      .execute();

    const result = await getFinancialSummary(userId);

    expect(result.total_investment).toEqual(65000);
    expect(result.expected_returns).toEqual(97500);
    expect(result.current_value).toEqual(97500);
    expect(result.roi_percentage).toEqual(50); // (97500 - 65000) / 65000 * 100 = 50%
    expect(result.farms_by_status).toHaveLength(2);

    // Check active farms group
    const activeGroup = result.farms_by_status.find(group => group.status === 'active');
    expect(activeGroup).toBeDefined();
    expect(activeGroup!.count).toEqual(2);
    expect(activeGroup!.total_investment).toEqual(50000);

    // Check planning farms group
    const planningGroup = result.farms_by_status.find(group => group.status === 'planning');
    expect(planningGroup).toBeDefined();
    expect(planningGroup!.count).toEqual(1);
    expect(planningGroup!.total_investment).toEqual(15000);
  });

  it('should handle zero investment amount correctly', async () => {
    // Create user
    const users = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashed_password',
        first_name: 'Test',
        last_name: 'User',
        phone: null
      })
      .returning()
      .execute();

    const userId = users[0].id;

    // Create farm with zero investment
    await db.insert(farmsTable)
      .values({
        user_id: userId,
        name: 'Free Farm',
        location: 'Test Location',
        gps_latitude: null,
        gps_longitude: null,
        size_hectares: '5.0',
        status: 'planning',
        current_phase: 'preparation',
        photo_url: null,
        investment_amount: '0.00',
        expected_return: '10000.00'
      })
      .execute();

    const result = await getFinancialSummary(userId);

    expect(result.total_investment).toEqual(0);
    expect(result.expected_returns).toEqual(10000);
    expect(result.roi_percentage).toEqual(0); // Should not divide by zero
  });

  it('should only include farms for the specified user', async () => {
    // Create two users
    const users = await db.insert(usersTable)
      .values([
        {
          email: 'user1@example.com',
          password_hash: 'hashed_password',
          first_name: 'User',
          last_name: 'One',
          phone: null
        },
        {
          email: 'user2@example.com',
          password_hash: 'hashed_password',
          first_name: 'User',
          last_name: 'Two',
          phone: null
        }
      ])
      .returning()
      .execute();

    const user1Id = users[0].id;
    const user2Id = users[1].id;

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
          investment_amount: '25000.00',
          expected_return: '37500.00'
        },
        {
          user_id: user2Id,
          name: 'User 2 Farm',
          location: 'Location 2',
          gps_latitude: null,
          gps_longitude: null,
          size_hectares: '15.0',
          status: 'active',
          current_phase: 'planting',
          photo_url: null,
          investment_amount: '40000.00',
          expected_return: '60000.00'
        }
      ])
      .execute();

    const result = await getFinancialSummary(user1Id);

    // Should only include user 1's farm
    expect(result.total_investment).toEqual(25000);
    expect(result.expected_returns).toEqual(37500);
    expect(result.farms_by_status).toHaveLength(1);
    expect(result.farms_by_status[0].count).toEqual(1);
  });
});
