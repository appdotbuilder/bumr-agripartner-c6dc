
import { db } from '../db';
import { eventsTable, farmsTable } from '../db/schema';
import { type Event } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function getFarmEvents(farmId: number, userId: number): Promise<Event[]> {
  try {
    // Query events with farm ownership verification
    const results = await db.select({
      id: eventsTable.id,
      farm_id: eventsTable.farm_id,
      title: eventsTable.title,
      description: eventsTable.description,
      event_date: eventsTable.event_date,
      event_type: eventsTable.event_type,
      created_at: eventsTable.created_at
    })
    .from(eventsTable)
    .innerJoin(farmsTable, eq(eventsTable.farm_id, farmsTable.id))
    .where(and(
      eq(eventsTable.farm_id, farmId),
      eq(farmsTable.user_id, userId)
    ))
    .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch farm events:', error);
    throw error;
  }
}
