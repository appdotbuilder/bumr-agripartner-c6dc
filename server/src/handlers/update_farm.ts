
import { db } from '../db';
import { farmsTable } from '../db/schema';
import { type UpdateFarmInput, type Farm } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function updateFarm(input: UpdateFarmInput, userId: number): Promise<Farm | null> {
  try {
    // Extract the farm ID and prepare update data
    const { id, ...updateData } = input;
    
    // Convert numeric fields to strings for database storage
    const dbUpdateData: any = {};
    for (const [key, value] of Object.entries(updateData)) {
      if (value !== undefined) {
        if (key === 'gps_latitude' || key === 'gps_longitude' || key === 'size_hectares' || 
            key === 'investment_amount' || key === 'expected_return') {
          dbUpdateData[key] = value !== null ? value.toString() : null;
        } else {
          dbUpdateData[key] = value;
        }
      }
    }

    // Only proceed if there's something to update
    if (Object.keys(dbUpdateData).length === 0) {
      // If no fields to update, just fetch and return the existing farm
      const existingFarms = await db.select()
        .from(farmsTable)
        .where(and(eq(farmsTable.id, id), eq(farmsTable.user_id, userId)))
        .execute();
      
      if (existingFarms.length === 0) {
        return null;
      }

      const farm = existingFarms[0];
      return {
        ...farm,
        gps_latitude: farm.gps_latitude ? parseFloat(farm.gps_latitude) : null,
        gps_longitude: farm.gps_longitude ? parseFloat(farm.gps_longitude) : null,
        size_hectares: parseFloat(farm.size_hectares),
        investment_amount: parseFloat(farm.investment_amount),
        expected_return: parseFloat(farm.expected_return)
      };
    }

    // Add updated_at timestamp
    dbUpdateData.updated_at = new Date();

    // Update the farm, ensuring it belongs to the user
    const result = await db.update(farmsTable)
      .set(dbUpdateData)
      .where(and(eq(farmsTable.id, id), eq(farmsTable.user_id, userId)))
      .returning()
      .execute();

    // Return null if no farm was updated (either doesn't exist or doesn't belong to user)
    if (result.length === 0) {
      return null;
    }

    // Convert numeric fields back to numbers before returning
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
    console.error('Farm update failed:', error);
    throw error;
  }
}
