
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import { 
  registerUserInputSchema, 
  loginUserInputSchema,
  createFarmInputSchema,
  updateFarmInputSchema,
  createEventInputSchema,
  createSupportMessageInputSchema
} from './schema';

// Import handlers
import { registerUser } from './handlers/register_user';
import { loginUser } from './handlers/login_user';
import { getDashboardSummary } from './handlers/get_dashboard_summary';
import { getUserFarms } from './handlers/get_user_farms';
import { getFarmById } from './handlers/get_farm_by_id';
import { createFarm } from './handlers/create_farm';
import { updateFarm } from './handlers/update_farm';
import { getFinancialSummary } from './handlers/get_financial_summary';
import { getFarmEvents } from './handlers/get_farm_events';
import { createEvent } from './handlers/create_event';
import { createSupportMessage } from './handlers/create_support_message';
import { getUserSupportMessages } from './handlers/get_user_support_messages';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Authentication routes
  registerUser: publicProcedure
    .input(registerUserInputSchema)
    .mutation(({ input }) => registerUser(input)),

  loginUser: publicProcedure
    .input(loginUserInputSchema)
    .mutation(({ input }) => loginUser(input)),

  // Dashboard routes (requires authentication - userId should come from context in real implementation)
  getDashboardSummary: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getDashboardSummary(input.userId)),

  // Farm management routes
  getUserFarms: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getUserFarms(input.userId)),

  getFarmById: publicProcedure
    .input(z.object({ farmId: z.number(), userId: z.number() }))
    .query(({ input }) => getFarmById(input.farmId, input.userId)),

  createFarm: publicProcedure
    .input(createFarmInputSchema.extend({ userId: z.number() }))
    .mutation(({ input }) => {
      const { userId, ...farmInput } = input;
      return createFarm(farmInput, userId);
    }),

  updateFarm: publicProcedure
    .input(updateFarmInputSchema.extend({ userId: z.number() }))
    .mutation(({ input }) => {
      const { userId, ...farmInput } = input;
      return updateFarm(farmInput, userId);
    }),

  // Financial routes
  getFinancialSummary: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getFinancialSummary(input.userId)),

  // Event management routes
  getFarmEvents: publicProcedure
    .input(z.object({ farmId: z.number(), userId: z.number() }))
    .query(({ input }) => getFarmEvents(input.farmId, input.userId)),

  createEvent: publicProcedure
    .input(createEventInputSchema.extend({ userId: z.number() }))
    .mutation(({ input }) => {
      const { userId, ...eventInput } = input;
      return createEvent(eventInput, userId);
    }),

  // Support routes
  createSupportMessage: publicProcedure
    .input(createSupportMessageInputSchema.extend({ userId: z.number() }))
    .mutation(({ input }) => {
      const { userId, ...messageInput } = input;
      return createSupportMessage(messageInput, userId);
    }),

  getUserSupportMessages: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getUserSupportMessages(input.userId)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`BUMR AgriPartner TRPC server listening at port: ${port}`);
}

start();
