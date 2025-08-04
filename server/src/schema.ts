
import { z } from 'zod';

// User schema
export const userSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  password_hash: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  phone: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type User = z.infer<typeof userSchema>;

// User registration input
export const registerUserInputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  first_name: z.string().min(2),
  last_name: z.string().min(2),
  phone: z.string().nullable()
});

export type RegisterUserInput = z.infer<typeof registerUserInputSchema>;

// User login input
export const loginUserInputSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

export type LoginUserInput = z.infer<typeof loginUserInputSchema>;

// User public profile (without sensitive data)
export const userProfileSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  first_name: z.string(),
  last_name: z.string(),
  phone: z.string().nullable(),
  created_at: z.coerce.date()
});

export type UserProfile = z.infer<typeof userProfileSchema>;

// Farm status enum
export const farmStatusSchema = z.enum(['planning', 'active', 'harvest', 'dormant', 'sold']);
export type FarmStatus = z.infer<typeof farmStatusSchema>;

// Farm phase enum
export const farmPhaseSchema = z.enum(['preparation', 'planting', 'growing', 'harvesting', 'processing', 'complete']);
export type FarmPhase = z.infer<typeof farmPhaseSchema>;

// Farm schema
export const farmSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  name: z.string(),
  location: z.string(),
  gps_latitude: z.number().nullable(),
  gps_longitude: z.number().nullable(),
  size_hectares: z.number().positive(),
  status: farmStatusSchema,
  current_phase: farmPhaseSchema,
  photo_url: z.string().url().nullable(),
  investment_amount: z.number().nonnegative(),
  expected_return: z.number().nonnegative(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Farm = z.infer<typeof farmSchema>;

// Create farm input
export const createFarmInputSchema = z.object({
  name: z.string().min(2),
  location: z.string().min(5),
  gps_latitude: z.number().min(-90).max(90).nullable(),
  gps_longitude: z.number().min(-180).max(180).nullable(),
  size_hectares: z.number().positive(),
  status: farmStatusSchema,
  current_phase: farmPhaseSchema,
  photo_url: z.string().url().nullable(),
  investment_amount: z.number().nonnegative(),
  expected_return: z.number().nonnegative()
});

export type CreateFarmInput = z.infer<typeof createFarmInputSchema>;

// Update farm input
export const updateFarmInputSchema = z.object({
  id: z.number(),
  name: z.string().min(2).optional(),
  location: z.string().min(5).optional(),
  gps_latitude: z.number().min(-90).max(90).nullable().optional(),
  gps_longitude: z.number().min(-180).max(180).nullable().optional(),
  size_hectares: z.number().positive().optional(),
  status: farmStatusSchema.optional(),
  current_phase: farmPhaseSchema.optional(),
  photo_url: z.string().url().nullable().optional(),
  investment_amount: z.number().nonnegative().optional(),
  expected_return: z.number().nonnegative().optional()
});

export type UpdateFarmInput = z.infer<typeof updateFarmInputSchema>;

// Event schema
export const eventSchema = z.object({
  id: z.number(),
  farm_id: z.number(),
  title: z.string(),
  description: z.string().nullable(),
  event_date: z.coerce.date(),
  event_type: z.enum(['planting', 'watering', 'fertilizing', 'harvesting', 'maintenance', 'inspection', 'other']),
  created_at: z.coerce.date()
});

export type Event = z.infer<typeof eventSchema>;

// Create event input
export const createEventInputSchema = z.object({
  farm_id: z.number(),
  title: z.string().min(2),
  description: z.string().nullable(),
  event_date: z.coerce.date(),
  event_type: z.enum(['planting', 'watering', 'fertilizing', 'harvesting', 'maintenance', 'inspection', 'other'])
});

export type CreateEventInput = z.infer<typeof createEventInputSchema>;

// Support message schema
export const supportMessageSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  subject: z.string(),
  message: z.string(),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type SupportMessage = z.infer<typeof supportMessageSchema>;

// Create support message input
export const createSupportMessageInputSchema = z.object({
  subject: z.string().min(5),
  message: z.string().min(10)
});

export type CreateSupportMessageInput = z.infer<typeof createSupportMessageInputSchema>;

// Dashboard summary schema
export const dashboardSummarySchema = z.object({
  total_farms: z.number(),
  total_investment: z.number(),
  expected_returns: z.number(),
  active_farms: z.number(),
  recent_events: z.array(eventSchema),
  notifications: z.array(z.object({
    id: z.number(),
    message: z.string(),
    type: z.enum(['info', 'warning', 'success', 'error']),
    created_at: z.coerce.date()
  }))
});

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;

// Financial summary schema
export const financialSummarySchema = z.object({
  total_investment: z.number(),
  expected_returns: z.number(),
  current_value: z.number(),
  roi_percentage: z.number(),
  farms_by_status: z.array(z.object({
    status: farmStatusSchema,
    count: z.number(),
    total_investment: z.number()
  }))
});

export type FinancialSummary = z.infer<typeof financialSummarySchema>;
