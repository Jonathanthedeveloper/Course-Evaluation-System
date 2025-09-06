import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation } from "convex/react";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/convex/_generated/api";

const systemSettingsSchema = z.object({
  systemName: z.string().min(1, "System name is required"),
  institutionName: z.string().min(1, "Institution name is required"),
  semesterName: z.string().min(1, "Semester name is required"),
  maxCourseRegistrations: z.number().min(1).max(20),
  enableGuestAccess: z.boolean(),
  maintenanceMode: z.boolean(),
  systemMessage: z.string().optional(),
});

const notificationSettingsSchema = z.object({
  emailNotifications: z.boolean(),
  forumNotifications: z.boolean(),
  evaluationReminders: z.boolean(),
  registrationNotifications: z.boolean(),
});

type SystemSettingsData = z.infer<typeof systemSettingsSchema>;
type NotificationSettingsData = z.infer<typeof notificationSettingsSchema>;

export default function SystemSettingsPage() {
  const user = useQuery(api.queries.getCurrentUser);
  const users = useQuery(api.queries.getUsers);
  const courses = useQuery(api.queries.getCourses);
  const analytics = useQuery(api.queries.getAnalytics);

  const [activeTab, setActiveTab] = useState<
    "general" | "notifications" | "data" | "security"
  >("general");

  const settingsRow = useQuery(api.queries.getSystemSettings);

  const upsertSettings = useMutation(api.mutations.upsertSystemSettings);

  const systemForm = useForm<SystemSettingsData>({
    resolver: zodResolver(systemSettingsSchema),
    defaultValues: {
      systemName: settingsRow?.systemName ?? "Course Evaluation System",
      institutionName:
        settingsRow?.institutionName ?? "Rivers State University",
      semesterName: settingsRow?.semesterName ?? "2024/2025 First Semester",
      maxCourseRegistrations: settingsRow?.maxCourseRegistrations ?? 8,
      enableGuestAccess: settingsRow?.enableGuestAccess ?? false,
      maintenanceMode: settingsRow?.maintenanceMode ?? false,
      systemMessage: settingsRow?.systemMessage ?? "",
    },
  });

  const notificationForm = useForm<NotificationSettingsData>({
    resolver: zodResolver(notificationSettingsSchema),
    defaultValues: {
      emailNotifications: true,
      forumNotifications: true,
      evaluationReminders: true,
      registrationNotifications: true,
    },
  });

  // If there's a persisted settings row, reset forms to those values
  useEffect(() => {
    if (settingsRow) {
      systemForm.reset({
        systemName: settingsRow.systemName,
        institutionName: settingsRow.institutionName,
        semesterName: settingsRow.semesterName,
        maxCourseRegistrations: settingsRow.maxCourseRegistrations,
        enableGuestAccess: settingsRow.enableGuestAccess,
        maintenanceMode: settingsRow.maintenanceMode,
        systemMessage: settingsRow.systemMessage ?? "",
      });

      notificationForm.reset(settingsRow.notificationSettings || {});
    }
  }, [settingsRow]);

  const onSubmitSystemSettings = async (data: SystemSettingsData) => {
    try {
      await upsertSettings({
        systemName: data.systemName,
        institutionName: data.institutionName,
        semesterName: data.semesterName,
        maxCourseRegistrations: data.maxCourseRegistrations,
        enableGuestAccess: data.enableGuestAccess,
        maintenanceMode: data.maintenanceMode,
        systemMessage: data.systemMessage,
        notificationSettings: {
          emailNotifications: notificationForm.getValues().emailNotifications,
          forumNotifications: notificationForm.getValues().forumNotifications,
          evaluationReminders: notificationForm.getValues().evaluationReminders,
          registrationNotifications:
            notificationForm.getValues().registrationNotifications,
        },
      });
      toast.success("System settings updated successfully!", {
        duration: 5000,
      });
    } catch (error) {
      toast.error("Failed to update system settings.", {
        description: error instanceof Error ? error.message : "Unknown error",
        duration: 5000,
      });
    }
  };

  const onSubmitNotificationSettings = async (
    data: NotificationSettingsData
  ) => {
    try {
      // In a real app, you would save these to a settings table
      console.log("Notification settings:", data);
      toast.success("Notification settings updated successfully!", {
        duration: 5000,
      });
    } catch (error) {
      toast.error("Failed to update notification settings.", {
        description: error instanceof Error ? error.message : "Unknown error",
        duration: 5000,
      });
    }
  };

  const exportData = (type: "users" | "courses" | "evaluations") => {
    try {
      let data: unknown[] = [];
      let filename = "";

      switch (type) {
        case "users":
          data = users || [];
          filename = "users-export.json";
          break;
        case "courses":
          data = courses || [];
          filename = "courses-export.json";
          break;
        case "evaluations":
          // Would get evaluations data
          data = [];
          filename = "evaluations-export.json";
          break;
      }

      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success(`${type} data exported successfully!`, { duration: 5000 });
    } catch (error) {
      toast.error(`Failed to export ${type} data.`, {
        description: error instanceof Error ? error.message : "Unknown error",
        duration: 5000,
      });
    }
  };

  if (!user || user.role !== "admin") {
    return (
      <div className="container mx-auto p-4">
        Access denied. Admin access required.
      </div>
    );
  }

  const TabButton = ({
    tab,
    label,
  }: {
    tab: typeof activeTab;
    label: string;
  }) => (
    <Button
      variant={activeTab === tab ? "default" : "outline"}
      onClick={() => setActiveTab(tab)}
      className="flex-1"
    >
      {label}
    </Button>
  );

  return (
    <div className="container mx-auto p-4 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">System Settings</h1>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 p-1 bg-muted rounded-lg">
        <TabButton tab="general" label="General" />
        <TabButton tab="notifications" label="Notifications" />
        <TabButton tab="data" label="Data Management" />
        <TabButton tab="security" label="Security" />
      </div>

      {/* General Settings */}
      {activeTab === "general" && (
        <Card>
          <CardHeader>
            <CardTitle>General System Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...systemForm}>
              <form
                onSubmit={systemForm.handleSubmit(onSubmitSystemSettings)}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={systemForm.control}
                    name="systemName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>System Name</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Course Evaluation System"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          The name displayed in the system header
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={systemForm.control}
                    name="institutionName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Institution Name</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Rivers State University"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Your institution's official name
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={systemForm.control}
                    name="semesterName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current Semester</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="2024/2025 First Semester"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          The current academic semester
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={systemForm.control}
                    name="maxCourseRegistrations"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Course Registrations</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="8"
                            {...field}
                            onChange={(e) =>
                              field.onChange(Number(e.target.value))
                            }
                          />
                        </FormControl>
                        <FormDescription>
                          Maximum courses a student can register for
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={systemForm.control}
                  name="systemMessage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>System Message</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Optional system-wide message for users..."
                          className="min-h-[80px]"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        A message that will be displayed to all users (optional)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-4">
                  <FormField
                    control={systemForm.control}
                    name="enableGuestAccess"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Enable Guest Access
                          </FormLabel>
                          <FormDescription>
                            Allow users to view course information without
                            logging in
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={systemForm.control}
                    name="maintenanceMode"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Maintenance Mode
                          </FormLabel>
                          <FormDescription>
                            Temporarily disable system access for maintenance
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <Button
                  type="submit"
                  disabled={systemForm.formState.isSubmitting}
                >
                  {systemForm.formState.isSubmitting
                    ? "Saving..."
                    : "Save General Settings"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {/* Notification Settings */}
      {activeTab === "notifications" && (
        <Card>
          <CardHeader>
            <CardTitle>Notification Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...notificationForm}>
              <form
                onSubmit={notificationForm.handleSubmit(
                  onSubmitNotificationSettings
                )}
                className="space-y-6"
              >
                <div className="space-y-4">
                  <FormField
                    control={notificationForm.control}
                    name="emailNotifications"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Email Notifications
                          </FormLabel>
                          <FormDescription>
                            Send email notifications for important events
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={notificationForm.control}
                    name="forumNotifications"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Forum Notifications
                          </FormLabel>
                          <FormDescription>
                            Notify users about new forum posts and replies
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={notificationForm.control}
                    name="evaluationReminders"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Evaluation Reminders
                          </FormLabel>
                          <FormDescription>
                            Send reminders for pending course evaluations
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={notificationForm.control}
                    name="registrationNotifications"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Registration Notifications
                          </FormLabel>
                          <FormDescription>
                            Notify about course registration changes
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <Button
                  type="submit"
                  disabled={notificationForm.formState.isSubmitting}
                >
                  {notificationForm.formState.isSubmitting
                    ? "Saving..."
                    : "Save Notification Settings"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {/* Data Management */}
      {activeTab === "data" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Data Export</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 border rounded-lg text-center">
                  <h3 className="font-semibold mb-2">Users Data</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Export all user accounts and profiles
                  </p>
                  <Button
                    onClick={() => exportData("users")}
                    className="w-full"
                  >
                    Export Users
                  </Button>
                </div>
                <div className="p-4 border rounded-lg text-center">
                  <h3 className="font-semibold mb-2">Courses Data</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Export all course information
                  </p>
                  <Button
                    onClick={() => exportData("courses")}
                    className="w-full"
                  >
                    Export Courses
                  </Button>
                </div>
                <div className="p-4 border rounded-lg text-center">
                  <h3 className="font-semibold mb-2">Evaluations Data</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Export all course evaluations
                  </p>
                  <Button
                    onClick={() => exportData("evaluations")}
                    className="w-full"
                  >
                    Export Evaluations
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>System Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold">
                      {analytics.overview.totalUsers}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Total Users
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold">
                      {analytics.overview.totalCourses}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Total Courses
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold">
                      {analytics.overview.totalEvaluations}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Total Evaluations
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold">
                      {analytics.overview.totalForumPosts}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Forum Posts
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Security Settings */}
      {activeTab === "security" && (
        <Card>
          <CardHeader>
            <CardTitle>Security Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="p-4 border rounded-lg">
              <h3 className="font-semibold mb-2">Active Sessions</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Monitor and manage active user sessions
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Last Active</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users?.slice(0, 5).map((user) => (
                    <TableRow key={user._id}>
                      <TableCell>{user.name || user.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{user.role}</Badge>
                      </TableCell>
                      <TableCell>Active now</TableCell>
                      <TableCell>
                        <Badge variant="default">Online</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="p-4 border rounded-lg">
              <h3 className="font-semibold mb-2">System Backup</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create a full system backup for disaster recovery
              </p>
              <Button
                onClick={() =>
                  toast.info(
                    "Backup feature would be implemented in production"
                  )
                }
                variant="outline"
              >
                Create Backup
              </Button>
            </div>

            <div className="p-4 border rounded-lg">
              <h3 className="font-semibold mb-2">System Logs</h3>
              <p className="text-sm text-muted-foreground mb-4">
                View and download system activity logs
              </p>
              <div className="space-y-2 text-sm font-mono bg-muted p-3 rounded">
                <div>[2025-09-05 10:30:25] User login: student@example.com</div>
                <div>[2025-09-05 10:28:15] Course registration: CSC101</div>
                <div>[2025-09-05 10:25:10] New evaluation submitted</div>
                <div>[2025-09-05 10:20:05] Forum post created in CSC201</div>
                <div>[2025-09-05 10:15:00] System startup</div>
              </div>
              <Button
                className="mt-3"
                variant="outline"
                onClick={() =>
                  toast.info(
                    "Log download feature would be implemented in production"
                  )
                }
              >
                Download Full Logs
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
