import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ListControls from "@/components/ui/list-controls";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/convex/_generated/api";

const courseSchema = z.object({
  title: z.string().min(1, "Course title is required"),
  code: z.string().min(1, "Course code is required"),
  outline: z.string().min(10, "Course outline must be at least 10 characters"),
});

type CourseFormData = z.infer<typeof courseSchema>;

export default function LecturerDashboard() {
  const user = useQuery(api.queries.getCurrentUser);
  const courses = useQuery(api.queries.getCourses);
  const evaluations = useQuery(api.queries.getEvaluationsByLecturer);
  const createCourse = useMutation(api.mutations.createCourse);
  const [open, setOpen] = useState(false);

  const form = useForm<CourseFormData>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      title: "",
      code: "",
      outline: "",
    },
  });

  const onSubmit = async (data: CourseFormData) => {
    if (!user) return;
    try {
      console.log("Creating course with data:", data, "lecturerId:", user._id);
      const newId = await createCourse({
        title: data.title,
        code: data.code,
        lecturerId: user._id,
        outline: data.outline,
      });
      console.log("createCourse returned id:", newId);
      toast.success(`Course created successfully (${newId})!`, {
        duration: 5000,
      });
      form.reset();
      setOpen(false);
    } catch (error) {
      console.error("createCourse error:", error);
      toast.error(
        `Failed to create course: ${error instanceof Error ? error.message : "Unknown error"}`,
        {
          duration: 5000,
        }
      );
    }
  };

  if (!user || user.role !== "lecturer") {
    return (
      <div className="container mx-auto p-4">
        Access denied. Lecturer access required.
      </div>
    );
  }

  const myCourses =
    courses?.filter((course) => course.lecturerId === user._id) || [];
  const myEvaluations = evaluations || [];

  // Local UI state for course list
  const [courseSearch, setCourseSearch] = useState("");
  const [coursePage, setCoursePage] = useState(1);
  const [coursePageSize, setCoursePageSize] = useState(5);

  const filteredCourses = myCourses.filter((c) =>
    `${c.title} ${c.code}`.toLowerCase().includes(courseSearch.toLowerCase())
  );

  const courseTotalPages = Math.max(
    1,
    Math.ceil(filteredCourses.length / coursePageSize)
  );

  const visibleCourses = filteredCourses.slice(
    (coursePage - 1) * coursePageSize,
    coursePage * coursePageSize
  );

  // Local UI state for evaluations list
  const [evalSearch, setEvalSearch] = useState("");
  const [evalPage, setEvalPage] = useState(1);
  const [evalPageSize, setEvalPageSize] = useState(5);

  const filteredEvals = myEvaluations.filter((e) =>
    `${e.courseName} ${e.courseCode} ${e.studentName}`
      .toLowerCase()
      .includes(evalSearch.toLowerCase())
  );

  const evalTotalPages = Math.max(
    1,
    Math.ceil(filteredEvals.length / evalPageSize)
  );

  const visibleEvals = filteredEvals.slice(
    (evalPage - 1) * evalPageSize,
    evalPage * evalPageSize
  );

  return (
    <div className="container mx-auto p-4 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lecturer Dashboard</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>Add Course</Button>
          </DialogTrigger>
          <DialogContent className="w-full sm:max-w-[600px] max-h-[90vh] overflow-auto">
            <DialogHeader>
              <DialogTitle>Add New Course</DialogTitle>
              <DialogDescription>
                Create a new course. Fill in the course details below.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Course Title</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Introduction to Computer Science"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Course Code</FormLabel>
                        <FormControl>
                          <Input placeholder="CSC101" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="outline"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Course Outline</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter detailed course outline, objectives, and structure..."
                          className="min-h-[120px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex flex-col sm:flex-row justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOpen(false)}
                    className="w-full sm:w-auto"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={form.formState.isSubmitting}
                    className="w-full sm:w-auto"
                  >
                    {form.formState.isSubmitting
                      ? "Creating..."
                      : "Create Course"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>My Courses</CardTitle>
          </CardHeader>
          <CardContent>
            <ListControls
              search={courseSearch}
              onSearch={(v) => {
                setCourseSearch(v);
                setCoursePage(1);
              }}
              pageSize={coursePageSize}
              onPageSizeChange={(n) => {
                setCoursePageSize(n);
                setCoursePage(1);
              }}
              page={coursePage}
              totalPages={courseTotalPages}
              onPageChange={(p) => setCoursePage(p)}
            />

            {myCourses.length === 0 ? (
              <p className="text-muted-foreground">No courses created yet.</p>
            ) : (
              <div className="space-y-4">
                {visibleCourses.map((course) => (
                  <div key={course._id} className="p-4 border rounded-lg">
                    <h3 className="font-semibold">{course.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {course.code}
                    </p>
                    <p className="text-sm mt-2 line-clamp-3">
                      {course.outline}
                    </p>
                    <div className="mt-3 flex flex-col sm:flex-row gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        asChild
                        className="w-full sm:w-auto"
                      >
                        <Link to={`/app/forum/${course._id}`}>
                          Course Forum
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Student Feedback</CardTitle>
          </CardHeader>
          <CardContent>
            <ListControls
              search={evalSearch}
              onSearch={(v) => {
                setEvalSearch(v);
                setEvalPage(1);
              }}
              pageSize={evalPageSize}
              onPageSizeChange={(n) => {
                setEvalPageSize(n);
                setEvalPage(1);
              }}
              page={evalPage}
              totalPages={evalTotalPages}
              onPageChange={(p) => setEvalPage(p)}
            />

            {myEvaluations.length === 0 ? (
              <p className="text-muted-foreground">No student feedback yet.</p>
            ) : (
              <div className="space-y-4">
                {visibleEvals.map((evaluation) => {
                  return (
                    <div key={evaluation._id} className="p-4 border rounded-lg">
                      <h4 className="font-semibold">{evaluation.courseName}</h4>
                      <p className="text-sm text-muted-foreground">
                        {evaluation.courseCode} - by {evaluation.studentName}
                      </p>
                      <div className="flex gap-2 mt-2">
                        <Badge variant="secondary">
                          Quality: {evaluation.ratings.contentQuality}/5
                        </Badge>
                        <Badge variant="secondary">
                          Pacing: {evaluation.ratings.pacing}/5
                        </Badge>
                        <Badge variant="secondary">
                          Relevance: {evaluation.ratings.relevance}/5
                        </Badge>
                        <Badge variant="secondary">
                          Overall: {evaluation.ratings.overall}/5
                        </Badge>
                      </div>
                      {evaluation.comments && (
                        <p className="text-sm mt-2 text-muted-foreground">
                          "{evaluation.comments}"
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
