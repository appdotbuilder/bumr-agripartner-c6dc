
import { useState } from 'react';
import { trpc } from '@/utils/trpc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { CreateEventInput, Event } from '../../../server/src/schema';

interface CreateEventFormProps {
  farmId: number;
  userId: number;
  onEventCreated: (event: Event) => void;
}

export function CreateEventForm({ farmId, userId, onEventCreated }: CreateEventFormProps) {
  const [formData, setFormData] = useState<CreateEventInput>({
    farm_id: farmId,
    title: '',
    description: null,
    event_date: new Date(),
    event_type: 'other'
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const newEvent = await trpc.createEvent.mutate({ ...formData, userId });
      onEventCreated(newEvent);
      // Reset form
      setFormData({
        farm_id: farmId,
        title: '',
        description: null,
        event_date: new Date(),
        event_type: 'other'
      });
    } catch (error) {
      console.error('Failed to create event:', error);
      alert('Failed to create event. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Format date for input (YYYY-MM-DDTHH:MM)
  const formatDateForInput = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Event Title</Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setFormData((prev: CreateEventInput) => ({ ...prev, title: e.target.value }))
          }
          placeholder="Planted corn seeds"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="event_type">Event Type</Label>
        <Select 
          value={formData.event_type || 'other'} 
          onValueChange={(value) => 
            setFormData((prev: CreateEventInput) => ({ 
              ...prev, 
              event_type: value as CreateEventInput['event_type']
            }))
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="planting">🌱 Planting</SelectItem>
            <SelectItem value="watering">💧 Watering</SelectItem>
            <SelectItem value="fertilizing">🌿 Fertilizing</SelectItem>
            <SelectItem value="harvesting">🌾 Harvesting</SelectItem>
            <SelectItem value="maintenance">🔧 Maintenance</SelectItem>
            <SelectItem value="inspection">🔍 Inspection</SelectItem>
            <SelectItem value="other">📝 Other</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="event_date">Event Date & Time</Label>
        <Input
          id="event_date"
          type="datetime-local"
          value={formatDateForInput(formData.event_date)}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setFormData((prev: CreateEventInput) => ({ 
              ...prev, 
              event_date: new Date(e.target.value)
            }))
          }
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description (Optional)</Label>
        <Textarea
          id="description"
          value={formData.description || ''}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
            setFormData((prev: CreateEventInput) => ({ 
              ...prev, 
              description: e.target.value || null 
            }))
          }
          placeholder="Additional details about this event..."
          rows={3}
        />
      </div>

      <Button type="submit" className="w-full bg-green-600 hover:bg-green-700" disabled={isLoading}>
        {isLoading ? 'Creating Event...' : 'Create Event'}
      </Button>
    </form>
  );
}
