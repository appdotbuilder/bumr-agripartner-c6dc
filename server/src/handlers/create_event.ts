
import { db } from '../db';
import { eventsTable, farmsTable } from '../db/schema';
import { type CreateEventInput, type Event } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function createEvent(input: CreateEventInput, userId: number): Promise<Event> {
  try {
    // First verify that the farm exists and belongs to the user
    const farm = await db.select()
      .from(farmsTable)
      .where(and(
        eq(farmsTable.id, input.farm_id),
        eq(farmsTable.user_id, userId)
      ))
      .limit(1)
      .execute();

    if (farm.length === 0) {
      throw new Error('Farm not found or access denied');
    }

    // Create the event
    const result = await db.insert(eventsTable)
      .values({
        farm_id: input.farm_id,
        title: input.title,
        description: input.description,
        event_date: input.event_date,
        event_type: input.event_type
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Event creation failed:', error);
    throw error;
  }
}
