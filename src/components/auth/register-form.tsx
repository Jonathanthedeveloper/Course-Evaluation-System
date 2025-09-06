import { useAuthActions } from "@convex-dev/auth/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "convex/react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate } from "react-router-dom";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";

const registerSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  matricNumber: z
    .string()
    // .regex(/^DE\.\d{4}\/\d{4}$/, "Matric number must be in format DE.YYYY/XXXX")
    .optional(),
  level: z.string().optional(),
  department: z.string().optional(),
  email: z.email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Password must contain at least one uppercase letter, one lowercase letter, and one number"
    ),
});

const adminRegisterSchema = registerSchema.partial({
  matricNumber: true,
  level: true,
  department: true,
});

type RegisterFormData = z.infer<typeof registerSchema>;
type AdminRegisterFormData = z.infer<typeof adminRegisterSchema>;
type FormData = RegisterFormData | AdminRegisterFormData;

export function RegisterForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const users = useQuery(api.queries.getUsers);

  const adminExists = users?.some((user) => user.role === "admin");

  const form = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      matricNumber: "",
      level: "",
      department: "",
      email: "",
      password: "",
    },
  });

  const { signIn } = useAuthActions();

  const navigate = useNavigate();
  const user = useQuery(api.queries.getCurrentUser);

  const onSubmit = async (data: FormData) => {
    // validate if admin exists before submitting
    // if admin exists, ensure matricNumber, level, department are provided
    if (!data.level?.trim() && adminExists) {
      form.setError("level", { message: "Level is required" });
      return;
    }

    if (!data.department?.trim() && adminExists) {
      form.setError("department", { message: "Department is required" });
      return;
    }

    if (!data.matricNumber?.trim() && adminExists) {
      form.setError("matricNumber", { message: "Matric number is required" });
      return;
    }

    try {
      const formData = new FormData();
      formData.append("email", data.email);
      formData.append("password", data.password);
      formData.append("flow", "signUp");
      formData.append("firstName", data.firstName!);
      formData.append("lastName", data.lastName!);

      if (adminExists) {
        formData.append("matricNumber", data.matricNumber!);
        formData.append("level", data.level!);
        formData.append("department", data.department!);
      }

      // First user to register becomes admin
      formData.append("role", adminExists ? "student" : "admin"); // Only students can register

      await signIn("password", formData);

      toast.success("Registration successful! Please log in.", {
        duration: 5000,
      });

      // Sign in the user immediately after registration
      const signInFormData = new FormData();
      signInFormData.append("email", data.email);
      signInFormData.append("password", data.password);
      signInFormData.append("flow", "signIn");
      await signIn("password", signInFormData);

      navigate("/auth/login");
    } catch (error) {
      toast.error("Registration failed. Please try again.", {
        description: error instanceof Error ? error.message : "Unknown error",
        duration: 5000,
      });
    }
  };

  if (user) return <Navigate to="/app" replace />;

  return (
    <div className={cn("grid gap-6", className)} {...props}>
      <div className="flex flex-col space-y-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          Create {!adminExists ? "Admin" : "Student"} Account
        </h1>
        <p className="text-sm text-muted-foreground">
          Enter your details to create your {!adminExists ? "admin" : "student"}{" "}
          account
        </p>
      </div>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4 md:min-w-lg"
        >
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>First Name</FormLabel>
                  <FormControl>
                    <Input placeholder="John" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Last Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input placeholder="john.doe@example.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    placeholder="Enter strong password"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {adminExists && (
            <>
              {" "}
              <FormField
                control={form.control}
                name="matricNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Matric Number</FormLabel>
                    <FormControl>
                      <Input placeholder="DE.2021/4411" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="level"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Level</FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select level" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="100">100 Level</SelectItem>
                            <SelectItem value="200">200 Level</SelectItem>
                            <SelectItem value="300">300 Level</SelectItem>
                            <SelectItem value="400">400 Level</SelectItem>
                            <SelectItem value="500">500 Level</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="department"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Department</FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Computer Science">
                              Computer Science
                            </SelectItem>
                            <SelectItem value="Mathematics">
                              Mathematics
                            </SelectItem>
                            <SelectItem value="Physics">Physics</SelectItem>
                            <SelectItem value="Chemistry">Chemistry</SelectItem>
                            <SelectItem value="Biology">Biology</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </>
          )}
          <Button type="submit" className="w-full">
            Create {!adminExists ? "Admin" : "Student"} Account
          </Button>
        </form>
      </Form>
      <div className="text-center text-sm">
        Already have an account?{" "}
        <Link
          to="/auth/login"
          className="underline underline-offset-4 hover:text-primary"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}
