
import { db } from '../db';
import { farmsTable, eventsTable, notificationsTable } from '../db/schema';
import { type DashboardSummary } from '../schema';
import { eq, desc, count, sum, and } from 'drizzle-orm';

export const getDashboardSummary = async (userId: number): Promise<DashboardSummary> => {
  try {
    // Get farm statistics
    const farmStats = await db.select({
      total_farms: count(),
      total_investment: sum(farmsTable.investment_amount),
      expected_returns: sum(farmsTable.expected_return),
      active_farms: count(farmsTable.id)
    })
    .from(farmsTable)
    .where(eq(farmsTable.user_id, userId))
    .execute();

    // Get active farms count separately
    const activeFarmsResult = await db.select({
      active_count: count()
    })
    .from(farmsTable)
    .where(and(
      eq(farmsTable.user_id, userId),
      eq(farmsTable.status, 'active')
    ))
    .execute();

    // Get recent events (last 10)
    const recentEventsResult = await db.select()
      .from(eventsTable)
      .innerJoin(farmsTable, eq(eventsTable.farm_id, farmsTable.id))
      .where(eq(farmsTable.user_id, userId))
      .orderBy(desc(eventsTable.created_at))
      .limit(10)
      .execute();

    // Get unread notifications (last 20)
    const notificationsResult = await db.select()
      .from(notificationsTable)
      .where(and(
        eq(notificationsTable.user_id, userId),
        eq(notificationsTable.is_read, 0)
      ))
      .orderBy(desc(notificationsTable.created_at))
      .limit(20)
      .execute();

    const stats = farmStats[0];
    const activeCount = activeFarmsResult[0];

    return {
      total_farms: stats.total_farms || 0,
      total_investment: stats.total_investment ? parseFloat(stats.total_investment) : 0,
      expected_returns: stats.expected_returns ? parseFloat(stats.expected_returns) : 0,
      active_farms: activeCount.active_count || 0,
      recent_events: recentEventsResult.map(result => ({
        id: result.events.id,
        farm_id: result.events.farm_id,
        title: result.events.title,
        description: result.events.description,
        event_date: result.events.event_date,
        event_type: result.events.event_type,
        created_at: result.events.created_at
      })),
      notifications: notificationsResult.map(notification => ({
        id: notification.id,
        message: notification.message,
        type: notification.type,
        created_at: notification.created_at
      }))
    };
  } catch (error) {
    console.error('Dashboard summary fetch failed:', error);
    throw error;
  }
};
