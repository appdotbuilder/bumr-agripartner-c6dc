
import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/utils/trpc';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import type { FinancialSummary as FinancialSummaryType } from '../../../server/src/schema';

interface FinancialSummaryProps {
  userId: number;
}

export function FinancialSummary({ userId }: FinancialSummaryProps) {
  const [summary, setSummary] = useState<FinancialSummaryType | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadFinancialSummary = useCallback(async () => {
    try {
      const data = await trpc.getFinancialSummary.query({ userId });
      setSummary(data);
    } catch (error) {
      console.error('Failed to load financial summary:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadFinancialSummary();
  }, [loadFinancialSummary]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'planning': return 'bg-blue-100 text-blue-800';
      case 'harvest': return 'bg-yellow-100 text-yellow-800';
      case 'dormant': return 'bg-gray-100 text-gray-800';
      case 'sold': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!summary) {
    return (
      <Alert>
        <AlertDescription>Failed to load financial summary.</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">💰 Financial Summary</h2>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Investment</CardTitle>
            <span className="text-2xl">💵</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${summary.total_investment.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Invested across all farms
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Expected Returns</CardTitle>
            <span className="text-2xl">📈</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              ${summary.expected_returns.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Projected total returns
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Value</CardTitle>
            <span className="text-2xl">💎</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${summary.current_value.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Current portfolio value
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ROI</CardTitle>
            <span className="text-2xl">🎯</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.roi_percentage.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">
              Return on investment
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ROI Progress */}
      <Card>
        <CardHeader>
          <CardTitle>Investment Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Progress to Target</span>
              <span className="text-sm text-gray-600">
                ${summary.current_value.toLocaleString()} / ${summary.expected_returns.toLocaleString()}
              </span>
            </div>
            <Progress 
              value={summary.expected_returns > 0 ? (summary.current_value / summary.expected_returns) * 100 : 0} 
              className="w-full"
            />
            <div className="grid grid-cols-3 gap-4 text-center text-sm">
              <div>
                <p className="font-medium">${summary.total_investment.toLocaleString()}</p>
                <p className="text-gray-600">Invested</p>
              </div>
              <div>
                <p className="font-medium">${summary.current_value.toLocaleString()}</p>
                <p className="text-gray-600">Current Value</p>
              </div>
              <div>
                <p className="font-medium text-green-600">${summary.expected_returns.toLocaleString()}</p>
                <p className="text-gray-600">Target</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Farms by Status */}
      <Card>
        <CardHeader>
          <CardTitle>Investment by Farm Status</CardTitle>
        </CardHeader>
        <CardContent>
          {summary.farms_by_status.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No farms to display</p>
          ) : (
            <div className="space-y-4">
              {summary.farms_by_status.map((statusGroup) => (
                <div key={statusGroup.status} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(statusGroup.status)}`}>
                      {statusGroup.status}
                    </div>
                    <span className="text-sm text-gray-600">
                      {statusGroup.count} farm{statusGroup.count !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">${statusGroup.total_investment.toLocaleString()}</p>
                    <p className="text-sm text-gray-600">
                      {summary.total_investment > 0 
                        ? `${((statusGroup.total_investment / summary.total_investment) * 100).toFixed(1)}%`
                        : '0%'
                      }
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
