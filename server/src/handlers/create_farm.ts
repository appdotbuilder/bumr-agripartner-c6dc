
import { db } from '../db';
import { farmsTable } from '../db/schema';
import { type CreateFarmInput, type Farm } from '../schema';

export const createFarm = async (input: CreateFarmInput, userId: number): Promise<Farm> => {
  try {
    // Insert farm record
    const result = await db.insert(farmsTable)
      .values({
        user_id: userId,
        name: input.name,
        location: input.location,
        gps_latitude: input.gps_latitude?.toString() || null, // Convert number to string for numeric column
        gps_longitude: input.gps_longitude?.toString() || null, // Convert number to string for numeric column
        size_hectares: input.size_hectares.toString(), // Convert number to string for numeric column
        status: input.status,
        current_phase: input.current_phase,
        photo_url: input.photo_url,
        investment_amount: input.investment_amount.toString(), // Convert number to string for numeric column
        expected_return: input.expected_return.toString() // Convert number to string for numeric column
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const farm = result[0];
    return {
      ...farm,
      gps_latitude: farm.gps_latitude ? parseFloat(farm.gps_latitude) : null, // Convert string back to number
      gps_longitude: farm.gps_longitude ? parseFloat(farm.gps_longitude) : null, // Convert string back to number
      size_hectares: parseFloat(farm.size_hectares), // Convert string back to number
      investment_amount: parseFloat(farm.investment_amount), // Convert string back to number
      expected_return: parseFloat(farm.expected_return) // Convert string back to number
    };
  } catch (error) {
    console.error('Farm creation failed:', error);
    throw error;
  }
};
