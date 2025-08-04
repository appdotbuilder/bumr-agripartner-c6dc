
import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/utils/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CreateFarmForm } from '@/components/CreateFarmForm';
import type { Farm } from '../../../server/src/schema';

interface FarmListProps {
  userId: number;
  onViewFarmDetails: (farmId: number) => void;
}

export function FarmList({ userId, onViewFarmDetails }: FarmListProps) {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const loadFarms = useCallback(async () => {
    try {
      const data = await trpc.getUserFarms.query({ userId });
      setFarms(data);
    } catch (error) {
      console.error('Failed to load farms:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadFarms();
  }, [loadFarms]);

  const handleFarmCreated = useCallback((newFarm: Farm) => {
    setFarms((prev: Farm[]) => [...prev, newFarm]);
    setShowCreateDialog(false);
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

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">My Farms</h2>
          <div className="h-10 w-32 bg-gray-200 rounded animate-pulse"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 bg-gray-200 rounded-lg animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">🚜 My Farms</h2>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="bg-green-600 hover:bg-green-700">
              + Add New Farm
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Farm</DialogTitle>
            </DialogHeader>
            <CreateFarmForm userId={userId} onFarmCreated={handleFarmCreated} />
          </DialogContent>
        </Dialog>
      </div>

      {farms.length === 0 ? (
        <Alert>
          <AlertDescription className="text-center py-8">
            <div className="text-6xl mb-4">🌱</div>
            <h3 className="text-lg font-semibold mb-2">No farms yet</h3>
            <p className="text-gray-600 mb-4">Get started by creating your first farm!</p>
            <Button 
              onClick={() => setShowCreateDialog(true)}
              className="bg-green-600 hover:bg-green-700"
            >
              Create Your First Farm
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {farms.map((farm: Farm) => (
            <Card key={farm.id} className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{farm.name}</CardTitle>
                    <p className="text-sm text-gray-600 mt-1">📍 {farm.location}</p>
                  </div>
                  {farm.photo_url && (
                    <div className="w-16 h-16 bg-gray-200 rounded-lg overflow-hidden">
                      <img 
                        src={farm.photo_url} 
                        alt={farm.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Size:</span>
                    <span className="font-medium">{farm.size_hectares} hectares</span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Investment:</span>
                    <span className="font-medium">${farm.investment_amount.toLocaleString()}</span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Expected Return:</span>
                    <span className="font-medium text-green-600">
                      ${farm.expected_return.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-3">
                    <Badge className={getStatusColor(farm.status)}>
                      {farm.status}
                    </Badge>
                    <Badge variant="outline" className={getPhaseColor(farm.current_phase)}>
                      {farm.current_phase}
                    </Badge>
                  </div>

                  <Button 
                    onClick={() => onViewFarmDetails(farm.id)}
                    className="w-full mt-4"
                    variant="outline"
                  >
                    View Details
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
