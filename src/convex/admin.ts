import { createAccount, getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { api } from "./_generated/api";
import { action } from "./_generated/server";

// Admin-only action to create a user with proper authentication
export const adminCreateUser = action({
  args: {
    email: v.string(),
    password: v.string(),
    role: v.union(
      v.literal("student"),
      v.literal("lecturer"),
      v.literal("admin")
    ),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    name: v.optional(v.string()),
    matricNumber: v.optional(v.string()),
    department: v.optional(v.string()),
    level: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Check if current user is admin
    const currentUserId = await getAuthUserId(ctx);
    if (!currentUserId) throw new Error("Not authenticated");

    const currentUser = await ctx.runQuery(api.queries.getCurrentUser);
    if (!currentUser || currentUser.role !== "admin") {
      throw new Error("Admin access required");
    }

    const profileData: Record<string, any> = {
      email: args.email,
      role: args.role,
    };

    if (args.firstName) profileData.firstName = args.firstName;
    if (args.lastName) profileData.lastName = args.lastName;
    if (args.name) profileData.name = args.name;
    if (args.matricNumber) profileData.matricNumber = args.matricNumber;
    if (args.department) profileData.department = args.department;
    if (args.level) profileData.level = args.level;

    // Use createAccount to properly create the user with authentication
    const result = await createAccount(ctx, {
      provider: "password",
      account: {
        id: args.email,
        secret: args.password,
      },
      profile: profileData,
    });

    return result;
  },
});
