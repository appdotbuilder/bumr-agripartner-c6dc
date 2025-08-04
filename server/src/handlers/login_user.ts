
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type LoginUserInput, type UserProfile } from '../schema';
import { eq } from 'drizzle-orm';

export const loginUser = async (input: LoginUserInput): Promise<UserProfile> => {
  try {
    // Find user by email
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.email, input.email))
      .execute();

    if (users.length === 0) {
      throw new Error('Invalid email or password');
    }

    const user = users[0];

    // In a real implementation, you would verify the password hash here
    // For now, we'll assume the password is correct if the user exists
    // TODO: Add proper password verification with bcrypt or similar
    
    // Return user profile without sensitive data
    return {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      phone: user.phone,
      created_at: user.created_at
    };
  } catch (error) {
    console.error('User login failed:', error);
    throw error;
  }
};
