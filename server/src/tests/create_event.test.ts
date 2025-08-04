
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, farmsTable, eventsTable } from '../db/schema';
import { type CreateEventInput } from '../schema';
import { createEvent } from '../handlers/create_event';
import { eq } from 'drizzle-orm';

// Test data
const testUser = {
  email: 'test@example.com',
  password_hash: 'hashedpassword',
  first_name: 'Test',
  last_name: 'User',
  phone: null
};

const testFarm = {
  name: 'Test Farm',
  location: 'Test Location',
  gps_latitude: null,
  gps_longitude: null,
  size_hectares: '10.5',
  status: 'active' as const,
  current_phase: 'growing' as const,
  photo_url: null,
  investment_amount: '50000.00',
  expected_return: '75000.00'
};

const testInput: CreateEventInput = {
  farm_id: 1, // Will be set dynamically in tests
  title: 'Test Event',
  description: 'A test event for the farm',
  event_date: new Date('2024-12-20T10:00:00Z'),
  event_type: 'planting'
};

describe('createEvent', () => {
  let userId: number;
  let farmId: number;
  let otherUserId: number;

  beforeEach(async () => {
    await createDB();

    // Create test user
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    userId = userResult[0].id;

    // Create another user for access control tests
    const otherUserResult = await db.insert(usersTable)
      .values({
        ...testUser,
        email: 'other@example.com'
      })
      .returning()
      .execute();
    otherUserId = otherUserResult[0].id;

    // Create test farm
    const farmResult = await db.insert(farmsTable)
      .values({
        ...testFarm,
        user_id: userId
      })
      .returning()
      .execute();
    farmId = farmResult[0].id;
  });

  afterEach(resetDB);

  it('should create an event successfully', async () => {
    const input = { ...testInput, farm_id: farmId };
    
    const result = await createEvent(input, userId);

    expect(result.id).toBeDefined();
    expect(result.farm_id).toEqual(farmId);
    expect(result.title).toEqual('Test Event');
    expect(result.description).toEqual('A test event for the farm');
    expect(result.event_date).toEqual(new Date('2024-12-20T10:00:00Z'));
    expect(result.event_type).toEqual('planting');
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save event to database', async () => {
    const input = { ...testInput, farm_id: farmId };
    
    const result = await createEvent(input, userId);

    const events = await db.select()
      .from(eventsTable)
      .where(eq(eventsTable.id, result.id))
      .execute();

    expect(events).toHaveLength(1);
    expect(events[0].farm_id).toEqual(farmId);
    expect(events[0].title).toEqual('Test Event');
    expect(events[0].description).toEqual('A test event for the farm');
    expect(events[0].event_date).toEqual(new Date('2024-12-20T10:00:00Z'));
    expect(events[0].event_type).toEqual('planting');
  });

  it('should create event with null description', async () => {
    const input = { 
      ...testInput, 
      farm_id: farmId,
      description: null 
    };
    
    const result = await createEvent(input, userId);

    expect(result.description).toBeNull();
  });

  it('should create events with different event types', async () => {
    const eventTypes = ['planting', 'watering', 'fertilizing', 'harvesting', 'maintenance', 'inspection', 'other'] as const;
    
    for (const eventType of eventTypes) {
      const input = { 
        ...testInput, 
        farm_id: farmId,
        title: `${eventType} event`,
        event_type: eventType 
      };
      
      const result = await createEvent(input, userId);
      expect(result.event_type).toEqual(eventType);
    }
  });

  it('should throw error when farm does not exist', async () => {
    const input = { ...testInput, farm_id: 999999 };

    await expect(createEvent(input, userId)).rejects.toThrow(/farm not found or access denied/i);
  });

  it('should throw error when user does not own the farm', async () => {
    const input = { ...testInput, farm_id: farmId };

    await expect(createEvent(input, otherUserId)).rejects.toThrow(/farm not found or access denied/i);
  });

  it('should handle future event dates', async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 30);
    
    const input = { 
      ...testInput, 
      farm_id: farmId,
      event_date: futureDate 
    };
    
    const result = await createEvent(input, userId);
    expect(result.event_date).toEqual(futureDate);
  });

  it('should handle past event dates', async () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 30);
    
    const input = { 
      ...testInput, 
      farm_id: farmId,
      event_date: pastDate 
    };
    
    const result = await createEvent(input, userId);
    expect(result.event_date).toEqual(pastDate);
  });
});
