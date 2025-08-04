
import { db } from '../db';
import { farmsTable } from '../db/schema';
import { type FinancialSummary } from '../schema';
import { eq, sum, count } from 'drizzle-orm';

export async function getFinancialSummary(userId: number): Promise<FinancialSummary> {
  try {
    // Get all farms for the user
    const userFarms = await db.select()
      .from(farmsTable)
      .where(eq(farmsTable.user_id, userId))
      .execute();

    // Calculate totals
    const totalInvestment = userFarms.reduce((sum, farm) => sum + parseFloat(farm.investment_amount), 0);
    const expectedReturns = userFarms.reduce((sum, farm) => sum + parseFloat(farm.expected_return), 0);
    
    // For current value, we'll use expected returns as a placeholder
    // In a real application, this might be calculated based on current market conditions
    const currentValue = expectedReturns;
    
    // Calculate ROI percentage
    const roiPercentage = totalInvestment > 0 ? ((expectedReturns - totalInvestment) / totalInvestment) * 100 : 0;

    // Group farms by status with aggregated data
    const farmsByStatus = await db.select({
      status: farmsTable.status,
      count: count(),
      total_investment: sum(farmsTable.investment_amount)
    })
    .from(farmsTable)
    .where(eq(farmsTable.user_id, userId))
    .groupBy(farmsTable.status)
    .execute();

    // Convert aggregated investment amounts from string to number
    const processedFarmsByStatus = farmsByStatus.map(item => ({
      status: item.status,
      count: item.count,
      total_investment: item.total_investment ? parseFloat(item.total_investment) : 0
    }));

    return {
      total_investment: totalInvestment,
      expected_returns: expectedReturns,
      current_value: currentValue,
      roi_percentage: roiPercentage,
      farms_by_status: processedFarmsByStatus
    };
  } catch (error) {
    console.error('Financial summary calculation failed:', error);
    throw error;
  }
}
