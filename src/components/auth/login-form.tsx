import { useAuthActions } from "@convex-dev/auth/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "convex/react";
import { Eye, EyeOff, GalleryVerticalEnd, Loader2Icon } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";

// Zod schema: login can be email OR matricNumber, so we'll allow either a valid email OR nonempty string
const loginSchema = z.object({
  identifier: z
    .string()
    .min(1, "Email or matric number is required")
    .refine(
      (val) => {
        // Valid if either a valid email or matric number (let's say matric number must be at least 4 chars)
        const emailCheck = z.string().email().safeParse(val);
        const matricCheck = val.length >= 4;
        return emailCheck.success || matricCheck;
      },
      {
        message:
          "Must be a valid email address or a matriculation number (min 4 chars)",
      }
    ),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormData = z.infer<typeof loginSchema>;

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { signIn } = useAuthActions();
  const [showPassword, setShowPassword] = useState(false);
  const user = useQuery(api.queries.getCurrentUser);

  console.log("User:", user);

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      const formData = new FormData();
      formData.append("email", data.identifier);
      formData.append("password", data.password);
      formData.append("flow", "signIn");
      await signIn("password", formData);
      toast.success("Login successful!", {
        duration: 3000,
      });
    } catch {
      toast.error("Login failed. Please check your credentials.", {
        duration: 3000,
      });
    }
  };

  // Role-based redirection after login
  if (user) {
    switch (user.role) {
      case "admin":
        return <Navigate to="/app/analytics" replace />;
      case "lecturer":
        return <Navigate to="/app/lecturer-dashboard" replace />;
      case "student":
      default:
        return <Navigate to="/app" replace />;
    }
  }

  return (
    <div className={cn("flex flex-col gap-8", className)} {...props}>
      <div className="flex flex-col items-center gap-2">
        <Link to="/" className="flex flex-col items-center gap-2 font-medium">
          <div className="flex size-8 items-center justify-center rounded-md">
            <GalleryVerticalEnd className="size-6" />
          </div>
          <span className="sr-only">Course Evaluation Portal</span>
        </Link>
        <h1 className="text-xl font-bold">
          Welcome to Course Evaluation Portal
        </h1>
        <div className="text-center text-sm">
          Don&apos;t have an account?{" "}
          <Link to="/auth/register" className="underline underline-offset-4">
            Sign up
          </Link>
        </div>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-6 md:min-w-xl"
        >
          <FormField
            control={form.control}
            name="identifier"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email or Matric Number</FormLabel>
                <FormControl>
                  <Input
                    placeholder="m@example.com or DE.2021/4411"
                    {...field}
                    type="text"
                    autoComplete="username"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem className="relative">
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Input
                      placeholder="********"
                      type={showPassword ? "text" : "password"}
                      {...field}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary focus:outline-none"
                      tabIndex={-1}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </FormControl>

                <FormMessage />
              </FormItem>
            )}
          />

          <Button
            type="submit"
            className="w-full"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting ? (
              <Loader2Icon className="animate-spin" />
            ) : (
              "Login"
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
}
