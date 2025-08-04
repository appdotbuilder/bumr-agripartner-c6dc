
import { db } from '../db';
import { farmsTable } from '../db/schema';
import { type Farm } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function getFarmById(farmId: number, userId: number): Promise<Farm | null> {
  try {
    const result = await db.select()
      .from(farmsTable)
      .where(and(
        eq(farmsTable.id, farmId),
        eq(farmsTable.user_id, userId)
      ))
      .execute();

    if (result.length === 0) {
      return null;
    }

    const farm = result[0];
    return {
      ...farm,
      gps_latitude: farm.gps_latitude ? parseFloat(farm.gps_latitude) : null,
      gps_longitude: farm.gps_longitude ? parseFloat(farm.gps_longitude) : null,
      size_hectares: parseFloat(farm.size_hectares),
      investment_amount: parseFloat(farm.investment_amount),
      expected_return: parseFloat(farm.expected_return)
    };
  } catch (error) {
    console.error('Failed to fetch farm by ID:', error);
    throw error;
  }
}
