
import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/utils/trpc';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { Farm, Event } from '../../../server/src/schema';

interface EventListProps {
  userId: number;
}

export function EventList({ userId }: EventListProps) {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const farmsData = await trpc.getUserFarms.query({ userId });
      setFarms(farmsData);

      // Load events for all farms initially
      if (farms.length > 0) {
        const allEvents: Event[] = [];
        for (const farm of farmsData) {
          try {
            const farmEvents = await trpc.getFarmEvents.query({ farmId: farm.id, userId });
            allEvents.push(...farmEvents);
          } catch (error) {
            console.error(`Failed to load events for farm ${farm.id}:`, error);
          }
        }
        // Sort events by date (newest first)
        allEvents.sort((a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime());
        setEvents(allEvents);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId, farms.length]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const loadEventsForFarm = useCallback(async (farmId: number) => {
    try {
      const farmEvents = await trpc.getFarmEvents.query({ farmId, userId });
      farmEvents.sort((a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime());
      setEvents(farmEvents);
    } catch (error) {
      console.error('Failed to load farm events:', error);
    }
  }, [userId]);

  const handleFarmChange = useCallback(async (value: string) => {
    setSelectedFarmId(value);
    if (value === 'all') {
      // Reload all events
      const allEvents: Event[] = [];
      for (const farm of farms) {
        try {
          const farmEvents = await trpc.getFarmEvents.query({ farmId: farm.id, userId });
          allEvents.push(...farmEvents);
        } catch (error) {
          console.error(`Failed to load events for farm ${farm.id}:`, error);
        }
      }
      allEvents.sort((a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime());
      setEvents(allEvents);
    } else {
      await loadEventsForFarm(parseInt(value));
    }
  }, [farms, userId, loadEventsForFarm]);

  const getEventTypeEmoji = (eventType: string) => {
    switch (eventType) {
      case 'planting': return '🌱';
      case 'watering': return '💧';
      case 'fertilizing': return '🌿';
      case 'harvesting': return '🌾';
      case 'maintenance': return '🔧';
      case 'inspection': return '🔍';
      default: return '📝';
    }
  };

  const getFarmName = (farmId: number) => {
    const farm = farms.find((f: Farm) => f.id === farmId);
    return farm ? farm.name : `Farm ${farmId}`;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-10 bg-gray-200 rounded w-48 mb-6"></div>
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">📅 Farm Events</h2>
        <div className="w-48">
          <Select value={selectedFarmId} onValueChange={handleFarmChange}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Farms</SelectItem>
              {farms.map((farm: Farm) => (
                <SelectItem key={farm.id} value={farm.id.toString()}>
                  {farm.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {farms.length === 0 ? (
        <Alert>
          <AlertDescription className="text-center py-8">
            <div className="text-6xl mb-4">🌱</div>
            <h3 className="text-lg font-semibold mb-2">No farms yet</h3>
            <p className="text-gray-600">Create a farm first to start tracking events!</p>
          </AlertDescription>
        </Alert>
      ) : events.length === 0 ? (
        <Alert>
          <AlertDescription className="text-center py-8">
            <div className="text-6xl mb-4">📅</div>
            <h3 className="text-lg font-semibold mb-2">No events yet</h3>
            <p className="text-gray-600">
              {selectedFarmId === 'all' 
                ? 'Start adding events to your farms to track activities!'
                : `No events recorded for ${getFarmName(parseInt(selectedFarmId))} yet.`
              }
            </p>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-4">
          {events.map((event: Event) => (
            <Card key={event.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{getEventTypeEmoji(event.event_type)}</span>
                    <div>
                      <h3 className="font-semibold">{event.title}</h3>
                      {event.description && (
                        <p className="text-gray-600 text-sm mt-1">{event.description}</p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                        <span>📍 {getFarmName(event.farm_id)}</span>
                        <span>🕒 {event.event_date.toLocaleDateString()} at {event.event_date.toLocaleTimeString()}</span>
                      </div>
                    </div>
                  </div>
                  <Badge variant="outline">{event.event_type}</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
