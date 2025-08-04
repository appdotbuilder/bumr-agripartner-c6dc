
import { db } from '../db';
import { farmsTable } from '../db/schema';
import { type Farm } from '../schema';
import { eq } from 'drizzle-orm';

export const getUserFarms = async (userId: number): Promise<Farm[]> => {
  try {
    const result = await db.select()
      .from(farmsTable)
      .where(eq(farmsTable.user_id, userId))
      .execute();

    // Convert numeric fields back to numbers before returning
    return result.map(farm => ({
      ...farm,
      gps_latitude: farm.gps_latitude ? parseFloat(farm.gps_latitude) : null,
      gps_longitude: farm.gps_longitude ? parseFloat(farm.gps_longitude) : null,
      size_hectares: parseFloat(farm.size_hectares),
      investment_amount: parseFloat(farm.investment_amount),
      expected_return: parseFloat(farm.expected_return)
    }));
  } catch (error) {
    console.error('Get user farms failed:', error);
    throw error;
  }
};
