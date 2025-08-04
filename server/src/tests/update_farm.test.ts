
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, farmsTable } from '../db/schema';
import { type UpdateFarmInput } from '../schema';
import { updateFarm } from '../handlers/update_farm';
import { eq, and } from 'drizzle-orm';

describe('updateFarm', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;
  let testFarmId: number;
  let otherUserId: number;

  beforeEach(async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          email: 'test@example.com',
          password_hash: 'hashedpassword',
          first_name: 'Test',
          last_name: 'User',
          phone: '+1234567890'
        },
        {
          email: 'other@example.com',
          password_hash: 'hashedpassword',
          first_name: 'Other',
          last_name: 'User',
          phone: '+0987654321'
        }
      ])
      .returning()
      .execute();

    testUserId = users[0].id;
    otherUserId = users[1].id;

    // Create test farm
    const farms = await db.insert(farmsTable)
      .values({
        user_id: testUserId,
        name: 'Original Farm',
        location: 'Original Location',
        gps_latitude: '40.7128',
        gps_longitude: '-74.0060',
        size_hectares: '10.50',
        status: 'planning',
        current_phase: 'preparation',
        photo_url: 'https://example.com/photo.jpg',
        investment_amount: '50000.00',
        expected_return: '75000.00'
      })
      .returning()
      .execute();

    testFarmId = farms[0].id;
  });

  it('should update farm fields successfully', async () => {
    const updateInput: UpdateFarmInput = {
      id: testFarmId,
      name: 'Updated Farm Name',
      location: 'Updated Location',
      size_hectares: 15.75,
      status: 'active',
      investment_amount: 60000.00
    };

    const result = await updateFarm(updateInput, testUserId);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(testFarmId);
    expect(result!.name).toEqual('Updated Farm Name');
    expect(result!.location).toEqual('Updated Location');
    expect(result!.size_hectares).toEqual(15.75);
    expect(result!.status).toEqual('active');
    expect(result!.investment_amount).toEqual(60000.00);
    
    // Unchanged fields should remain the same
    expect(result!.current_phase).toEqual('preparation');
    expect(result!.expected_return).toEqual(75000.00);
    expect(result!.user_id).toEqual(testUserId);
  });

  it('should update GPS coordinates correctly', async () => {
    const updateInput: UpdateFarmInput = {
      id: testFarmId,
      gps_latitude: 41.8781,
      gps_longitude: -87.6298
    };

    const result = await updateFarm(updateInput, testUserId);

    expect(result).not.toBeNull();
    expect(result!.gps_latitude).toEqual(41.8781);
    expect(result!.gps_longitude).toEqual(-87.6298);
  });

  it('should handle null GPS coordinates', async () => {
    const updateInput: UpdateFarmInput = {
      id: testFarmId,
      gps_latitude: null,
      gps_longitude: null
    };

    const result = await updateFarm(updateInput, testUserId);

    expect(result).not.toBeNull();
    expect(result!.gps_latitude).toBeNull();
    expect(result!.gps_longitude).toBeNull();
  });

  it('should save updated data to database', async () => {
    const updateInput: UpdateFarmInput = {
      id: testFarmId,
      name: 'Database Test Farm',
      investment_amount: 80000.00
    };

    await updateFarm(updateInput, testUserId);

    // Verify data was saved to database
    const farms = await db.select()
      .from(farmsTable)
      .where(eq(farmsTable.id, testFarmId))
      .execute();

    expect(farms).toHaveLength(1);
    expect(farms[0].name).toEqual('Database Test Farm');
    expect(parseFloat(farms[0].investment_amount)).toEqual(80000.00);
    expect(farms[0].updated_at).toBeInstanceOf(Date);
  });

  it('should return null when farm does not exist', async () => {
    const updateInput: UpdateFarmInput = {
      id: 99999, // Non-existent farm ID
      name: 'Non-existent Farm'
    };

    const result = await updateFarm(updateInput, testUserId);

    expect(result).toBeNull();
  });

  it('should return null when farm belongs to different user', async () => {
    const updateInput: UpdateFarmInput = {
      id: testFarmId,
      name: 'Unauthorized Update'
    };

    const result = await updateFarm(updateInput, otherUserId);

    expect(result).toBeNull();

    // Verify farm was not updated
    const farms = await db.select()
      .from(farmsTable)
      .where(eq(farmsTable.id, testFarmId))
      .execute();

    expect(farms[0].name).toEqual('Original Farm'); // Should remain unchanged
  });

  it('should return existing farm when no fields to update', async () => {
    const updateInput: UpdateFarmInput = {
      id: testFarmId
      // No other fields provided
    };

    const result = await updateFarm(updateInput, testUserId);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(testFarmId);
    expect(result!.name).toEqual('Original Farm');
    expect(result!.location).toEqual('Original Location');
    expect(result!.size_hectares).toEqual(10.50);
    expect(result!.investment_amount).toEqual(50000.00);
  });

  it('should update farm phase and status together', async () => {
    const updateInput: UpdateFarmInput = {
      id: testFarmId,
      status: 'harvest',
      current_phase: 'harvesting'
    };

    const result = await updateFarm(updateInput, testUserId);

    expect(result).not.toBeNull();
    expect(result!.status).toEqual('harvest');
    expect(result!.current_phase).toEqual('harvesting');
  });

  it('should handle photo URL updates', async () => {
    const updateInput: UpdateFarmInput = {
      id: testFarmId,
      photo_url: 'https://example.com/new-photo.jpg'
    };

    const result = await updateFarm(updateInput, testUserId);

    expect(result).not.toBeNull();
    expect(result!.photo_url).toEqual('https://example.com/new-photo.jpg');
  });

  it('should handle null photo URL', async () => {
    const updateInput: UpdateFarmInput = {
      id: testFarmId,
      photo_url: null
    };

    const result = await updateFarm(updateInput, testUserId);

    expect(result).not.toBeNull();
    expect(result!.photo_url).toBeNull();
  });
});
