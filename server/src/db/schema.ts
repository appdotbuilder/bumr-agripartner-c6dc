
import { serial, text, pgTable, timestamp, numeric, integer, varchar, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const farmStatusEnum = pgEnum('farm_status', ['planning', 'active', 'harvest', 'dormant', 'sold']);
export const farmPhaseEnum = pgEnum('farm_phase', ['preparation', 'planting', 'growing', 'harvesting', 'processing', 'complete']);
export const eventTypeEnum = pgEnum('event_type', ['planting', 'watering', 'fertilizing', 'harvesting', 'maintenance', 'inspection', 'other']);
export const supportStatusEnum = pgEnum('support_status', ['open', 'in_progress', 'resolved', 'closed']);
export const notificationTypeEnum = pgEnum('notification_type', ['info', 'warning', 'success', 'error']);

// Users table
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  password_hash: text('password_hash').notNull(),
  first_name: varchar('first_name', { length: 100 }).notNull(),
  last_name: varchar('last_name', { length: 100 }).notNull(),
  phone: varchar('phone', { length: 20 }),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Farms table
export const farmsTable = pgTable('farms', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  location: text('location').notNull(),
  gps_latitude: numeric('gps_latitude', { precision: 10, scale: 8 }),
  gps_longitude: numeric('gps_longitude', { precision: 11, scale: 8 }),
  size_hectares: numeric('size_hectares', { precision: 8, scale: 2 }).notNull(),
  status: farmStatusEnum('status').notNull(),
  current_phase: farmPhaseEnum('current_phase').notNull(),
  photo_url: text('photo_url'),
  investment_amount: numeric('investment_amount', { precision: 12, scale: 2 }).notNull(),
  expected_return: numeric('expected_return', { precision: 12, scale: 2 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Events table
export const eventsTable = pgTable('events', {
  id: serial('id').primaryKey(),
  farm_id: integer('farm_id').notNull().references(() => farmsTable.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  event_date: timestamp('event_date').notNull(),
  event_type: eventTypeEnum('event_type').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Support messages table
export const supportMessagesTable = pgTable('support_messages', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  subject: varchar('subject', { length: 255 }).notNull(),
  message: text('message').notNull(),
  status: supportStatusEnum('status').notNull().default('open'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Notifications table
export const notificationsTable = pgTable('notifications', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  message: text('message').notNull(),
  type: notificationTypeEnum('type').notNull().default('info'),
  is_read: integer('is_read').notNull().default(0), // 0 = false, 1 = true
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(usersTable, ({ many }) => ({
  farms: many(farmsTable),
  supportMessages: many(supportMessagesTable),
  notifications: many(notificationsTable),
}));

export const farmsRelations = relations(farmsTable, ({ one, many }) => ({
  user: one(usersTable, {
    fields: [farmsTable.user_id],
    references: [usersTable.id],
  }),
  events: many(eventsTable),
}));

export const eventsRelations = relations(eventsTable, ({ one }) => ({
  farm: one(farmsTable, {
    fields: [eventsTable.farm_id],
    references: [farmsTable.id],
  }),
}));

export const supportMessagesRelations = relations(supportMessagesTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [supportMessagesTable.user_id],
    references: [usersTable.id],
  }),
}));

export const notificationsRelations = relations(notificationsTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [notificationsTable.user_id],
    references: [usersTable.id],
  }),
}));

// TypeScript types for the table schemas
export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;
export type Farm = typeof farmsTable.$inferSelect;
export type NewFarm = typeof farmsTable.$inferInsert;
export type Event = typeof eventsTable.$inferSelect;
export type NewEvent = typeof eventsTable.$inferInsert;
export type SupportMessage = typeof supportMessagesTable.$inferSelect;
export type NewSupportMessage = typeof supportMessagesTable.$inferInsert;
export type Notification = typeof notificationsTable.$inferSelect;
export type NewNotification = typeof notificationsTable.$inferInsert;

// Export all tables and relations for proper query building
export const tables = {
  users: usersTable,
  farms: farmsTable,
  events: eventsTable,
  supportMessages: supportMessagesTable,
  notifications: notificationsTable,
};
