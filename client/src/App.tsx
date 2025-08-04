
import { useState, useCallback } from 'react';
import { trpc } from '@/utils/trpc';
import type { UserProfile, LoginUserInput, RegisterUserInput } from '../../server/src/schema';
import { LoginForm } from '@/components/LoginForm';
import { RegisterForm } from '@/components/RegisterForm';
import { Dashboard } from '@/components/Dashboard';
import { FarmList } from '@/components/FarmList';
import { FarmDetails } from '@/components/FarmDetails';
import { FinancialSummary } from '@/components/FinancialSummary';
import { EventList } from '@/components/EventList';
import { SupportMessages } from '@/components/SupportMessages';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type ViewType = 'dashboard' | 'farms' | 'farm-details' | 'financial' | 'events' | 'support';

function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const [selectedFarmId, setSelectedFarmId] = useState<number | null>(null);
  const [showRegister, setShowRegister] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = useCallback(async (input: LoginUserInput) => {
    setIsLoading(true);
    try {
      const userProfile = await trpc.loginUser.mutate(input);
      setUser(userProfile);
      setCurrentView('dashboard');
    } catch (error) {
      console.error('Login failed:', error);
      alert('Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleRegister = useCallback(async (input: RegisterUserInput) => {
    setIsLoading(true);
    try {
      await trpc.registerUser.mutate(input);
      // After successful registration, automatically log in
      await handleLogin({ email: input.email, password: input.password });
      setShowRegister(false);
    } catch (error) {
      console.error('Registration failed:', error);
      alert('Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [handleLogin]);

  const handleLogout = useCallback(() => {
    setUser(null);
    setCurrentView('dashboard');
    setSelectedFarmId(null);
  }, []);

  const handleViewFarmDetails = useCallback((farmId: number) => {
    setSelectedFarmId(farmId);
    setCurrentView('farm-details');
  }, []);

  const handleBackToFarms = useCallback(() => {
    setSelectedFarmId(null);
    setCurrentView('farms');
  }, []);

  // Authentication screen
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-green-800 mb-2">🌾 BUMR AgriPartner</h1>
            <p className="text-gray-600">Your trusted farm management partner</p>
          </div>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-center">
                {showRegister ? 'Create Account' : 'Welcome Back'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {showRegister ? (
                <RegisterForm onSubmit={handleRegister} isLoading={isLoading} />
              ) : (
                <LoginForm onSubmit={handleLogin} isLoading={isLoading} />
              )}
              
              <div className="mt-4 text-center">
                <Button
                  variant="ghost"
                  onClick={() => setShowRegister(!showRegister)}
                  className="text-green-600 hover:text-green-700"
                >
                  {showRegister ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Main application
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-green-800">🌾 BUMR AgriPartner</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">
                Welcome, {user.first_name} {user.last_name}
              </span>
              <Button variant="outline" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={currentView} onValueChange={(value) => setCurrentView(value as ViewType)}>
          <TabsList className="grid w-full grid-cols-6 mb-8">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              📊 Dashboard
            </TabsTrigger>
            <TabsTrigger value="farms" className="flex items-center gap-2">
              🚜 My Farms
            </TabsTrigger>
            <TabsTrigger value="financial" className="flex items-center gap-2">
              💰 Finance
            </TabsTrigger>
            <TabsTrigger value="events" className="flex items-center gap-2">
              📅 Events
            </TabsTrigger>
            <TabsTrigger value="support" className="flex items-center gap-2">
              🆘 Support
            </TabsTrigger>
            {currentView === 'farm-details' && (
              <TabsTrigger value="farm-details" className="flex items-center gap-2">
                🏡 Farm Details
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="dashboard">
            <Dashboard userId={user.id} />
          </TabsContent>

          <TabsContent value="farms">
            <FarmList userId={user.id} onViewFarmDetails={handleViewFarmDetails} />
          </TabsContent>

          <TabsContent value="farm-details">
            {selectedFarmId && (
              <FarmDetails 
                farmId={selectedFarmId} 
                userId={user.id} 
                onBack={handleBackToFarms}
              />
            )}
          </TabsContent>

          <TabsContent value="financial">
            <FinancialSummary userId={user.id} />
          </TabsContent>

          <TabsContent value="events">
            <EventList userId={user.id} />
          </TabsContent>

          <TabsContent value="support">
            <SupportMessages userId={user.id} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default App;
