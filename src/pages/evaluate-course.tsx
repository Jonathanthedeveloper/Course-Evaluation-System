import { zodResolver } from "@hookform/resolvers/zod";
import {
  useQuery as useConvexQuery,
  useMutation,
  useQuery,
} from "convex/react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import ListControls from "@/components/ui/list-controls";

const evalSchema = z.object({
  courseId: z.string().min(1, "Course is required"),
  ratings: z.object({
    contentQuality: z.number().min(1).max(5, "Rating must be between 1 and 5"),
    pacing: z.number().min(1).max(5, "Rating must be between 1 and 5"),
    relevance: z.number().min(1).max(5, "Rating must be between 1 and 5"),
    overall: z.number().min(1).max(5, "Rating must be between 1 and 5"),
  }),
  // comments are optional — allow empty comments so users can submit ratings only
  comments: z.string().optional(),
});

type EvalFormData = z.infer<typeof evalSchema>;

export default function EvaluateCoursePage() {
  const courses = useQuery(api.queries.getRegisteredCourses);
  const currentUser = useConvexQuery(api.queries.getCurrentUser);
  const submitEvaluation = useMutation(api.mutations.submitEvaluation);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const filtered = (courses || []).filter(
    (c) =>
      c && `${c.title} ${c.code}`.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  const form = useForm<EvalFormData>({
    resolver: zodResolver(evalSchema),
    defaultValues: {
      courseId: (selectedCourse?._id ?? undefined) as unknown as string,
      ratings: {
        contentQuality: 3,
        pacing: 3,
        relevance: 3,
        overall: 3,
      },
      comments: "",
    },
  });

  // keep form.courseId in sync with selectedCourse
  useEffect(() => {
    if (selectedCourse) {
      form.setValue("courseId", String(selectedCourse._id));
    }
  }, [selectedCourse]);

  const onSubmit: (data: EvalFormData) => Promise<void> = async (data) => {
    if (!currentUser) {
      toast.error("You must be logged in to evaluate a course.");
      return;
    }
    try {
      await submitEvaluation({
        courseId: data.courseId as unknown as Id<"courses">,
        studentId: currentUser._id,
        ratings: data.ratings,
        comments: data.comments,
      });
      toast.success("Course evaluation submitted successfully!", {
        duration: 5000,
      });
      form.reset();
      setIsFormOpen(false);
    } catch (error) {
      toast.error("Failed to submit course evaluation.", {
        description: error instanceof Error ? error.message : "Unknown error",
        duration: 5000,
      });
    }
  };

  const EvaluationForm = () => (
    <div className="space-y-6">
      <div className="p-4 bg-muted rounded-lg">
        <h3 className="font-semibold mb-2">Course Outline:</h3>
        <p className="text-sm whitespace-pre-wrap">
          {selectedCourse?.outline || "No outline available"}
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="ratings.contentQuality"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Content Quality (1-5)</FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      defaultValue={field.value.toString()}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select rating" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 - Poor</SelectItem>
                        <SelectItem value="2">2 - Below Average</SelectItem>
                        <SelectItem value="3">3 - Average</SelectItem>
                        <SelectItem value="4">4 - Good</SelectItem>
                        <SelectItem value="5">5 - Excellent</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="ratings.pacing"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Course Pacing (1-5)</FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      defaultValue={field.value.toString()}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select rating" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 - Too Slow</SelectItem>
                        <SelectItem value="2">2 - Slow</SelectItem>
                        <SelectItem value="3">3 - Appropriate</SelectItem>
                        <SelectItem value="4">4 - Fast</SelectItem>
                        <SelectItem value="5">5 - Too Fast</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="ratings.relevance"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Content Relevance (1-5)</FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      defaultValue={field.value.toString()}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select rating" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 - Not Relevant</SelectItem>
                        <SelectItem value="2">2 - Somewhat Relevant</SelectItem>
                        <SelectItem value="3">
                          3 - Moderately Relevant
                        </SelectItem>
                        <SelectItem value="4">4 - Very Relevant</SelectItem>
                        <SelectItem value="5">5 - Highly Relevant</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="ratings.overall"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Overall Rating (1-5)</FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      defaultValue={field.value.toString()}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select rating" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 - Poor</SelectItem>
                        <SelectItem value="2">2 - Below Average</SelectItem>
                        <SelectItem value="3">3 - Average</SelectItem>
                        <SelectItem value="4">4 - Good</SelectItem>
                        <SelectItem value="5">5 - Excellent</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="comments"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Additional Comments</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Please provide detailed feedback about the course outline, structure, and any suggestions for improvement..."
                    className="min-h-[120px]"
                    {...field}
                  />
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
            {form.formState.isSubmitting
              ? "Submitting..."
              : "Submit Course Evaluation"}
          </Button>
        </form>
      </Form>
    </div>
  );

  if (!currentUser) {
    return (
      <div className="container mx-auto p-4">
        Please log in to evaluate courses.
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle>Select Course to Evaluate</CardTitle>
          <p className="text-sm text-muted-foreground">
            Choose a course from your enrolled courses to provide feedback.
          </p>
        </CardHeader>
        <CardContent>
          <div>
            <ListControls
              search={search}
              onSearch={(v) => {
                setSearch(v);
                setPage(1);
              }}
              pageSize={pageSize}
              onPageSizeChange={(n) => {
                setPageSize(n);
                setPage(1);
              }}
              page={page}
              totalPages={totalPages}
              onPageChange={(p) => setPage(p)}
            />

            <div className="space-y-4">
              {visible && visible.length > 0 ? (
                visible
                  .filter((courseItem) => courseItem !== null)
                  .map((courseItem) => (
                    <Card
                      key={courseItem._id}
                      className="cursor-pointer hover:shadow-md transition-shadow"
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-semibold">
                              {courseItem.title}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              Code: {courseItem.code}
                            </p>
                            <p className="text-sm mt-2">{courseItem.outline}</p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCourse(courseItem);
                              setIsFormOpen(true);
                            }}
                          >
                            Evaluate
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">
                    No courses available for evaluation.
                  </p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mobile: Sheet */}
      <div className="md:hidden">
        <Sheet open={isFormOpen} onOpenChange={setIsFormOpen}>
          <SheetContent
            side="bottom"
            className="h-[90vh] overflow-y-auto w-full"
          >
            <SheetHeader>
              <SheetTitle>
                Evaluate Course: {selectedCourse?.title || "Unknown Course"}
              </SheetTitle>
            </SheetHeader>
            <div className="mt-6">
              <EvaluationForm />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop: Dialog */}
      <div className="hidden md:block">
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogContent className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Evaluate Course: {selectedCourse?.title || "Unknown Course"}
              </DialogTitle>
            </DialogHeader>
            <div className="mt-6">
              <EvaluationForm />
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
