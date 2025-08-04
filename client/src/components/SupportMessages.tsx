
import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/utils/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { SupportMessage, CreateSupportMessageInput } from '../../../server/src/schema';

interface SupportMessagesProps {
  userId: number;
}

export function SupportMessages({ userId }: SupportMessagesProps) {
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [formData, setFormData] = useState<CreateSupportMessageInput>({
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadMessages = useCallback(async () => {
    try {
      const data = await trpc.getUserSupportMessages.query({ userId });
      // Sort by creation date (newest first)
      data.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setMessages(data);
    } catch (error) {
      console.error('Failed to load support messages:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const newMessage = await trpc.createSupportMessage.mutate({ ...formData, userId });
      setMessages((prev: SupportMessage[]) => [newMessage, ...prev]);
      setFormData({ subject: '', message: '' });
      setShowCreateDialog(false);
    } catch (error) {
      console.error('Failed to create support message:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'resolved': return 'bg-green-100 text-green-800';
      case 'closed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusEmoji = (status: string) => {
    switch (status) {
      case 'open': return '🔵';
      case 'in_progress': return '🟡';
      case 'resolved': return '✅';
      case 'closed': return '🔒';
      default: return '❓';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="flex justify-between items-center mb-6">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="h-10 bg-gray-200 rounded w-32"></div>
          </div>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">🆘 Support Messages</h2>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              + New Message
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Send Support Message</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  value={formData.subject}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: CreateSupportMessageInput) => ({ ...prev, subject: e.target.value }))
                  }
                  placeholder="Brief description of your issue"
                  required
                  minLength={5}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  value={formData.message}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setFormData((prev: CreateSupportMessageInput) => ({ ...prev, message: e.target.value }))
                  }
                  placeholder="Please describe your issue in detail..."
                  rows={5}
                  required
                  minLength={10}
                />
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Sending...' : 'Send Message'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {messages.length === 0 ? (
        <Alert>
          <AlertDescription className="text-center py-8">
            <div className="text-6xl mb-4">📬</div>
            <h3 className="text-lg font-semibold mb-2">No support messages yet</h3>
            <p className="text-gray-600 mb-4">Need help? Send us a message!</p>
            <Button 
              onClick={() => setShowCreateDialog(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Send First Message
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-4">
          {messages.map((message: SupportMessage) => (
            <Card key={message.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{message.subject}</CardTitle>
                    <p className="text-sm text-gray-600 mt-1">
                      Created: {message.created_at.toLocaleDateString()} at {message.created_at.toLocaleTimeString()}
                    </p>
                    {message.updated_at.getTime() !== message.created_at.getTime() && (
                      <p className="text-sm text-gray-600">
                        Updated: {message.updated_at.toLocaleDateString()} at {message.updated_at.toLocaleTimeString()}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span>{getStatusEmoji(message.status)}</span>
                    <Badge className={getStatusColor(message.status)}>
                      {message.status.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap text-gray-700">
                  {message.message}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {messages.length > 0 && (
        <div className="text-center text-sm text-gray-500 mt-8">
          <p>Need more help? Our support team is here to assist you!</p>
          <p>Response time: Usually within 24 hours</p>
        </div>
      )}
    </div>
  );
}
