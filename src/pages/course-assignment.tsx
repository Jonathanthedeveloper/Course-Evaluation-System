import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "convex/react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useState } from "react";

const assignmentSchema = z.object({
  courseId: z.string().min(1, "Please select a course"),
  lecturerId: z.string().min(1, "Please select a lecturer"),
});

type AssignmentFormData = z.infer<typeof assignmentSchema>;

export default function CourseAssignmentPage() {
  const [open, setOpen] = useState(false);
  const user = useQuery(api.queries.getCurrentUser);
  const courses = useQuery(api.queries.getCourses);
  const users = useQuery(api.queries.getUsers);
  const assignLecturer = useMutation(api.mutations.assignLecturerToCourse);

  const form = useForm<AssignmentFormData>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: {
      courseId: "",
      lecturerId: "",
    },
  });

  const onSubmit = async (data: AssignmentFormData) => {
    try {
      await assignLecturer({
        courseId: data.courseId as Id<"courses">,
        lecturerId: data.lecturerId as Id<"users">,
      });
      toast.success("Lecturer assigned successfully!", { duration: 5000 });
      form.reset();
      setOpen(false);
    } catch (error) {
      toast.error("Failed to assign lecturer.", {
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

  const lecturers = users?.filter((u) => u.role === "lecturer") || [];
  const coursesWithLecturers =
    courses?.map((course) => {
      const lecturer = users?.find((u) => u._id === course.lecturerId);
      return {
        ...course,
        lecturerName:
          lecturer?.name ||
          lecturer?.firstName + " " + lecturer?.lastName ||
          "Unassigned",
        lecturerEmail: lecturer?.email || "N/A",
      };
    }) || [];

  return (
    <div className="container mx-auto p-4 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Course Assignment</h1>
        <div className="flex gap-2">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>Assign Lecturer</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Assign Lecturer to Course</DialogTitle>
                <DialogDescription>
                  Select a course and assign a lecturer to it.
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                >
                  <FormField
                    control={form.control}
                    name="courseId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Course</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select a course" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {courses?.map((course) => (
                              <SelectItem key={course._id} value={course._id}>
                                {course.title} ({course.code})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="lecturerId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Lecturer</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select a lecturer" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {lecturers.map((lecturer) => (
                              <SelectItem
                                key={lecturer._id}
                                value={lecturer._id}
                              >
                                {lecturer.name ||
                                  `${lecturer.firstName} ${lecturer.lastName}`}{" "}
                                ({lecturer.email})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={form.formState.isSubmitting}
                    >
                      {form.formState.isSubmitting
                        ? "Assigning..."
                        : "Assign Lecturer"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Courses</CardTitle>
            <Badge variant="outline">{courses?.length || 0}</Badge>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{courses?.length || 0}</div>
            <p className="text-xs text-muted-foreground">Courses in system</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Assigned Courses
            </CardTitle>
            <Badge variant="outline">
              {coursesWithLecturers.filter((c) => c.lecturerId).length}
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {coursesWithLecturers.filter((c) => c.lecturerId).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Courses with lecturers
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Available Lecturers
            </CardTitle>
            <Badge variant="outline">{lecturers.length}</Badge>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{lecturers.length}</div>
            <p className="text-xs text-muted-foreground">Lecturers in system</p>
          </CardContent>
        </Card>
      </div>

      {/* Current Assignments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Current Course Assignments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course Code</TableHead>
                  <TableHead>Course Title</TableHead>
                  <TableHead>Lecturer</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {coursesWithLecturers.map((course) => (
                  <TableRow key={course._id}>
                    <TableCell className="font-medium">{course.code}</TableCell>
                    <TableCell>{course.title}</TableCell>
                    <TableCell>{course.lecturerName}</TableCell>
                    <TableCell>{course.lecturerEmail}</TableCell>
                    <TableCell>
                      <Badge
                        variant={course.lecturerId ? "default" : "secondary"}
                      >
                        {course.lecturerId ? "Assigned" : "Unassigned"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
