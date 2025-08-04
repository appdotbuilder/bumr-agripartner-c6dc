
import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/utils/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { CreateEventForm } from '@/components/CreateEventForm';
import type { Farm, Event } from '../../../server/src/schema';

interface FarmDetailsProps {
  farmId: number;
  userId: number;
  onBack: () => void;
}

export function FarmDetails({ farmId, userId, onBack }: FarmDetailsProps) {
  const [farm, setFarm] = useState<Farm | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateEventDialog, setShowCreateEventDialog] = useState(false);

  const loadFarmDetails = useCallback(async () => {
    try {
      const [farmData, eventsData] = await Promise.all([
        trpc.getFarmById.query({ farmId, userId }),
        trpc.getFarmEvents.query({ farmId, userId })
      ]);
      setFarm(farmData);
      setEvents(eventsData);
    } catch (error) {
      console.error('Failed to load farm details:', error);
    } finally {
      setIsLoading(false);
    }
  }, [farmId, userId]);

  useEffect(() => {
    loadFarmDetails();
  }, [loadFarmDetails]);

  const handleEventCreated = useCallback((newEvent: Event) => {
    setEvents((prev: Event[]) => [newEvent, ...prev]);
    setShowCreateEventDialog(false);
  }, []);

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

  const getPhaseColor = (phase: string) => {
    switch (phase) {
      case 'preparation': return 'bg-purple-100 text-purple-800';
      case 'planting': return 'bg-green-100 text-green-800';
      case 'growing': return 'bg-emerald-100 text-emerald-800';
      case 'harvesting': return 'bg-orange-100 text-orange-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'complete': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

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

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 bg-gray-200 rounded-lg"></div>
            <div className="h-64 bg-gray-200 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!farm) {
    return (
      <Alert>
        <AlertDescription>Farm not found or you don't have access to it.</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={onBack}>
            ← Back to Farms
          </Button>
          <h2 className="text-2xl font-bold">🏡 {farm.name}</h2>
        </div>
        <Dialog open={showCreateEventDialog} onOpenChange={setShowCreateEventDialog}>
          <DialogTrigger asChild>
            <Button className="bg-green-600 hover:bg-green-700">
              + Add Event
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Farm Event</DialogTitle>
            </DialogHeader>
            <CreateEventForm 
              farmId={farmId} 
              userId={userId} 
              onEventCreated={handleEventCreated} 
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Farm Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              📋 Farm Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {farm.photo_url && (
              <div className="w-full h-48 bg-gray-200 rounded-lg overflow-hidden">
                <img 
                  src={farm.photo_url} 
                  alt={farm.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Location</p>
                <p className="font-medium">📍 {farm.location}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Size</p>
                <p className="font-medium">{farm.size_hectares} hectares</p>
              </div>
            </div>

            {(farm.gps_latitude && farm.gps_longitude) && (
              <div>
                <p className="text-sm text-gray-600">GPS Coordinates</p>
                <p className="font-medium">
                  {farm.gps_latitude.toFixed(6)}, {farm.gps_longitude.toFixed(6)}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Badge className={getStatusColor(farm.status)}>
                {farm.status}
              </Badge>
              <Badge variant="outline" className={getPhaseColor(farm.current_phase)}>
                {farm.current_phase}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t">
              <div>
                <p className="text-sm text-gray-600">Investment</p>
                <p className="text-lg font-bold">${farm.investment_amount.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Expected Return</p>
                <p className="text-lg font-bold text-green-600">
                  ${farm.expected_return.toLocaleString()}
                </p>
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-600">ROI</p>
              <p className="text-lg font-bold">
                {farm.investment_amount > 0 
                  ? `${((farm.expected_return - farm.investment_amount) / farm.investment_amount * 100).toFixed(1)}%`
                  : '0%'
                }
              </p>
            </div>

            <div className="text-xs text-gray-500 pt-2 border-t">
              Created: {farm.created_at.toLocaleDateString()}
            </div>
          </CardContent>
        </Card>

        {/* Farm Events */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              📅 Farm Events
            </CardTitle>
          </CardHeader>
          <CardContent>
            {events.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-4">📝</div>
                <p className="text-gray-500 mb-4">No events recorded yet</p>
                <Button 
                  onClick={() => setShowCreateEventDialog(true)}
                  variant="outline"
                >
                  Add First Event
                </Button>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {events.map((event: Event) => (
                  <div key={event.id} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{getEventTypeEmoji(event.event_type)}</span>
                        <div>
                          <h4 className="font-medium">{event.title}</h4>
                          {event.description && (
                            <p className="text-sm text-gray-600 mt-1">{event.description}</p>
                          )}
                        </div>
                      </div>
                      <Badge variant="outline">{event.event_type}</Badge>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      {event.event_date.toLocaleDateString()} • {event.event_date.toLocaleTimeString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
