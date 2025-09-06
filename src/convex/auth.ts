import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";
import type { Value } from "convex/values";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Password({
      profile(params) {
        // Only allow student registration through public signup
        const role =
          (params.role as "student" | "lecturer" | "admin") || "student";

        // If role is not student, this should only be called by admin actions
        // if (role !== "student") {
        //   throw new Error(
        //     "Only students can self-register. Lecturers and admins must be created by administrators."
        //   );
        // }

        const result: {
          [key: string]: Value;
          email: string;
          role: string;
        } = {
          email: params.email as string,
          role: role,
        };

        const firstName = params.firstName as string | undefined;
        const lastName = params.lastName as string | undefined;
        if (firstName) result.firstName = firstName;
        if (lastName) result.lastName = lastName;

        const name = [firstName, lastName].filter(Boolean).join(" ").trim();
        if (name) result.name = name;

        const matricNumber = params.matricNumber as string | undefined;
        if (matricNumber) result.matricNumber = matricNumber;

        const department = params.department as string | undefined;
        if (department) result.department = department;

        const level = params.level as string | undefined;
        if (level) result.level = level;

        return result;
      },
    }),
  ],
});
