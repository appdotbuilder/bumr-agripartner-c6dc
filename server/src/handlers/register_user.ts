
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type RegisterUserInput, type UserProfile } from '../schema';

export const registerUser = async (input: RegisterUserInput): Promise<UserProfile> => {
  try {
    // Hash the password using Bun's built-in password hashing
    const password_hash = await Bun.password.hash(input.password);

    // Insert user record
    const result = await db.insert(usersTable)
      .values({
        email: input.email,
        password_hash,
        first_name: input.first_name,
        last_name: input.last_name,
        phone: input.phone
      })
      .returning()
      .execute();

    const user = result[0];
    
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
    console.error('User registration failed:', error);
    throw error;
  }
};
