
import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/utils/trpc';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { DashboardSummary } from '../../../server/src/schema';

interface DashboardProps {
  userId: number;
}

export function Dashboard({ userId }: DashboardProps) {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const data = await trpc.getDashboardSummary.query({ userId });
      setSummary(data);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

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
        <AlertDescription>Failed to load dashboard data.</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Farms</CardTitle>
            <span className="text-2xl">🚜</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.total_farms}</div>
            <p className="text-xs text-muted-foreground">
              {summary.active_farms} currently active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Investment</CardTitle>
            <span className="text-2xl">💰</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${summary.total_investment.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Across all your farms
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Expected Returns</CardTitle>
            <span className="text-2xl">📈</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${summary.expected_returns.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Projected earnings
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ROI Potential</CardTitle>
            <span className="text-2xl">🎯</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.total_investment > 0 
                ? `${((summary.expected_returns - summary.total_investment) / summary.total_investment * 100).toFixed(1)}%`
                : '0%'
              }
            </div>
            <p className="text-xs text-muted-foreground">
              Return on investment
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Events */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              📅 Recent Events
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary.recent_events.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No recent events</p>
            ) : (
              <div className="space-y-3">
                {summary.recent_events.slice(0, 5).map((event) => (
                  <div key={event.id} className="flex items-start justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <h4 className="font-medium">{event.title}</h4>
                      {event.description && (
                        <p className="text-sm text-gray-600 mt-1">{event.description}</p>
                      )}
                      <p className="text-xs text-gray-500 mt-2">
                        {event.event_date.toLocaleDateString()}
                      </p>
                    </div>
                    <Badge variant="outline">{event.event_type}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              🔔 Notifications
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary.notifications.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No new notifications</p>
            ) : (
              <div className="space-y-3">
                {summary.notifications.slice(0, 5).map((notification) => (
                  <Alert key={notification.id}>
                    <AlertDescription className="flex items-start justify-between">
                      <span>{notification.message}</span>
                      <Badge 
                        variant={
                          notification.type === 'error' ? 'destructive' : 
                          notification.type === 'warning' ? 'secondary' : 'default'
                        }
                      >
                        {notification.type}
                      </Badge>
                    </AlertDescription>
                  </Alert>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
