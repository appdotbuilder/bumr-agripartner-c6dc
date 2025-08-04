
import { useState } from 'react';
import { trpc } from '@/utils/trpc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { CreateFarmInput, Farm } from '../../../server/src/schema';

interface CreateFarmFormProps {
  userId: number;
  onFarmCreated: (farm: Farm) => void;
}

export function CreateFarmForm({ userId, onFarmCreated }: CreateFarmFormProps) {
  const [formData, setFormData] = useState<CreateFarmInput>({
    name: '',
    location: '',
    gps_latitude: null,
    gps_longitude: null,
    size_hectares: 0,
    status: 'planning',
    current_phase: 'preparation',
    photo_url: null,
    investment_amount: 0,
    expected_return: 0
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const newFarm = await trpc.createFarm.mutate({ ...formData, userId });
      onFarmCreated(newFarm);
    } catch (error) {
      console.error('Failed to create farm:', error);
      alert('Failed to create farm. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Farm Name</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData((prev: CreateFarmInput) => ({ ...prev, name: e.target.value }))
            }
            placeholder="Green Valley Farm"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="size_hectares">Size (Hectares)</Label>
          <Input
            id="size_hectares"
            type="number"
            step="0.1"
            min="0.1"
            value={formData.size_hectares}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData((prev: CreateFarmInput) => ({ 
                ...prev, 
                size_hectares: parseFloat(e.target.value) || 0 
              }))
            }
            placeholder="10.5"
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="location">Location</Label>
        <Input
          id="location"
          value={formData.location}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setFormData((prev: CreateFarmInput) => ({ ...prev, location: e.target.value }))
          }
          placeholder="Rural County, State, Country"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="gps_latitude">GPS Latitude (Optional)</Label>
          <Input
            id="gps_latitude"
            type="number"
            step="any"
            min="-90"
            max="90"
            value={formData.gps_latitude || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData((prev: CreateFarmInput) => ({ 
                ...prev, 
                gps_latitude: e.target.value ? parseFloat(e.target.value) : null 
              }))
            }
            placeholder="40.7128"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="gps_longitude">GPS Longitude (Optional)</Label>
          <Input
            id="gps_longitude"
            type="number"
            step="any"
            min="-180"
            max="180"
            value={formData.gps_longitude || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData((prev: CreateFarmInput) => ({ 
                ...prev, 
                gps_longitude: e.target.value ? parseFloat(e.target.value) : null 
              }))
            }
            placeholder="-74.0060"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select 
            value={formData.status || 'planning'} 
            onValueChange={(value) => 
              setFormData((prev: CreateFarmInput) => ({ 
                ...prev, 
                status: value as CreateFarmInput['status']
              }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="planning">Planning</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="harvest">Harvest</SelectItem>
              <SelectItem value="dormant">Dormant</SelectItem>
              <SelectItem value="sold">Sold</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="current_phase">Current Phase</Label>
          <Select 
            value={formData.current_phase || 'preparation'} 
            onValueChange={(value) => 
              setFormData((prev: CreateFarmInput) => ({ 
                ...prev, 
                current_phase: value as CreateFarmInput['current_phase']
              }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="preparation">Preparation</SelectItem>
              <SelectItem value="planting">Planting</SelectItem>
              <SelectItem value="growing">Growing</SelectItem>
              <SelectItem value="harvesting">Harvesting</SelectItem>
              <SelectItem value="processing">Processing</SelectItem>
              <SelectItem value="complete">Complete</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="photo_url">Photo URL (Optional)</Label>
        <Input
          id="photo_url"
          type="url"
          value={formData.photo_url || ''}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setFormData((prev: CreateFarmInput) => ({ 
              ...prev, 
              photo_url: e.target.value || null 
            }))
          }
          placeholder="https://example.com/farm-photo.jpg"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="investment_amount">Investment Amount ($)</Label>
          <Input
            id="investment_amount"
            type="number"
            min="0"
            step="0.01"
            value={formData.investment_amount}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData((prev: CreateFarmInput) => ({ 
                ...prev, 
                investment_amount: parseFloat(e.target.value) || 0 
              }))
            }
            placeholder="50000"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="expected_return">Expected Return ($)</Label>
          <Input
            id="expected_return"
            type="number"
            min="0"
            step="0.01"
            value={formData.expected_return}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData((prev: CreateFarmInput) => ({ 
                ...prev, 
                expected_return: parseFloat(e.target.value) || 0 
              }))
            }
            placeholder="75000"
            required
          />
        </div>
      </div>

      <Button type="submit" className="w-full bg-green-600 hover:bg-green-700" disabled={isLoading}>
        {isLoading ? 'Creating Farm...' : 'Create Farm'}
      </Button>
    </form>
  );
}
