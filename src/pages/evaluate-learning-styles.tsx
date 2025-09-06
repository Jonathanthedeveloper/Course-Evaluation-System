import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "convex/react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { api } from "@/convex/_generated/api";
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group";

const quizSchema = z.object({
  answers: z
    .array(z.enum(["A", "B", "C", "D"]))
    .length(16, "All questions must be answered"),
});

type QuizFormData = z.infer<typeof quizSchema>;

const questions = [
  {
    id: "q1",
    text: "When I study, I prefer to:",
    options: [
      { value: "A", label: "Read textbooks and take notes" },
      { value: "B", label: "Watch videos or demonstrations" },
      { value: "C", label: "Do hands-on activities or experiments" },
      { value: "D", label: "Listen to lectures or discussions" },
    ],
  },
  {
    id: "q2",
    text: "I remember information best when I:",
    options: [
      { value: "A", label: "Write it down multiple times" },
      { value: "B", label: "See it in pictures or diagrams" },
      { value: "C", label: "Practice it physically" },
      { value: "D", label: "Hear it explained aloud" },
    ],
  },
  {
    id: "q3",
    text: "When solving problems, I prefer to:",
    options: [
      { value: "A", label: "Work through them step by step on paper" },
      { value: "B", label: "Visualize the problem in my mind" },
      { value: "C", label: "Use physical objects or models" },
      { value: "D", label: "Talk through the problem with someone" },
    ],
  },
  {
    id: "q4",
    text: "I prefer to study:",
    options: [
      { value: "A", label: "Alone in a quiet place" },
      { value: "B", label: "With visual aids and charts" },
      { value: "C", label: "In a group with hands-on activities" },
      { value: "D", label: "With background music or discussion" },
    ],
  },
  {
    id: "q5",
    text: "When learning a new skill, I prefer to:",
    options: [
      { value: "A", label: "Read instructions carefully" },
      { value: "B", label: "Watch someone demonstrate it" },
      { value: "C", label: "Try it out immediately" },
      { value: "D", label: "Have someone explain it to me" },
    ],
  },
  {
    id: "q6",
    text: "I understand concepts best when:",
    options: [
      { value: "A", label: "I read detailed explanations" },
      { value: "B", label: "I see diagrams or flowcharts" },
      { value: "C", label: "I can manipulate objects" },
      { value: "D", label: "I discuss them with others" },
    ],
  },
  {
    id: "q7",
    text: "When preparing for exams, I prefer to:",
    options: [
      { value: "A", label: "Write out summaries and notes" },
      { value: "B", label: "Create mind maps or diagrams" },
      { value: "C", label: "Use flashcards and practice tests" },
      { value: "D", label: "Study with a group and discuss" },
    ],
  },
  {
    id: "q8",
    text: "I prefer assignments that involve:",
    options: [
      { value: "A", label: "Writing essays or reports" },
      { value: "B", label: "Creating presentations or posters" },
      { value: "C", label: "Building models or doing experiments" },
      { value: "D", label: "Giving oral presentations" },
    ],
  },
  {
    id: "q9",
    text: "When I need to remember something, I:",
    options: [
      { value: "A", label: "Write it down in a list" },
      { value: "B", label: "Create a mental picture" },
      { value: "C", label: "Associate it with physical movement" },
      { value: "D", label: "Repeat it out loud" },
    ],
  },
  {
    id: "q10",
    text: "I prefer teachers who:",
    options: [
      { value: "A", label: "Give detailed written instructions" },
      { value: "B", label: "Use visual aids and demonstrations" },
      { value: "C", label: "Let us do hands-on activities" },
      { value: "D", label: "Engage in class discussions" },
    ],
  },
  {
    id: "q11",
    text: "When working on group projects, I prefer to:",
    options: [
      { value: "A", label: "Take notes and organize information" },
      { value: "B", label: "Create visual presentations" },
      { value: "C", label: "Build prototypes or models" },
      { value: "D", label: "Lead discussions and presentations" },
    ],
  },
  {
    id: "q12",
    text: "I prefer to learn new software by:",
    options: [
      { value: "A", label: "Reading the manual" },
      { value: "B", label: "Watching tutorial videos" },
      { value: "C", label: "Experimenting with the features" },
      { value: "D", label: "Having someone guide me through it" },
    ],
  },
  {
    id: "q13",
    text: "When I'm confused about something, I prefer to:",
    options: [
      { value: "A", label: "Look it up in books or online" },
      { value: "B", label: "Find diagrams or videos about it" },
      { value: "C", label: "Try different approaches to figure it out" },
      { value: "D", label: "Ask someone to explain it" },
    ],
  },
  {
    id: "q14",
    text: "I prefer to organize my thoughts by:",
    options: [
      { value: "A", label: "Making written lists and outlines" },
      { value: "B", label: "Creating visual diagrams" },
      { value: "C", label: "Moving around and acting things out" },
      { value: "D", label: "Talking through ideas with others" },
    ],
  },
  {
    id: "q15",
    text: "When learning a new language, I prefer to:",
    options: [
      { value: "A", label: "Study grammar rules and vocabulary lists" },
      { value: "B", label: "Watch movies or videos in that language" },
      { value: "C", label: "Practice with native speakers" },
      { value: "D", label: "Listen to audio lessons" },
    ],
  },
  {
    id: "q16",
    text: "I prefer to relax by:",
    options: [
      { value: "A", label: "Reading a book" },
      { value: "B", label: "Watching TV or movies" },
      { value: "C", label: "Playing sports or exercising" },
      { value: "D", label: "Talking with friends" },
    ],
  },
];

export default function EvaluateLearningStylesPage() {
  const submitQuiz = useMutation(api.mutations.submitLearningStyle);
  const user = useQuery(api.queries.getCurrentUser);

  const form = useForm<QuizFormData>({
    resolver: zodResolver(quizSchema),
    defaultValues: {
      answers: Array(16).fill(undefined) as unknown as QuizFormData["answers"],
    },
  });

  const onSubmit = async (data: QuizFormData) => {
    if (!user) return;
    try {
      await submitQuiz({ studentId: user._id, answers: data.answers });
      toast.success("Learning style evaluation submitted successfully!", {
        duration: 5000,
      });
      form.reset();
    } catch (error) {
      toast.error("Failed to submit learning style evaluation.", {
        description: error instanceof Error ? error.message : "Unknown error",
        duration: 5000,
      });
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto p-4">
        Please log in to take the learning style evaluation.
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle>Learning Style Evaluation</CardTitle>
          <p className="text-sm text-muted-foreground">
            Answer all 16 questions to determine your preferred learning style.
            This will help us understand how you learn best.
            {user.role === "lecturer" && (
              <span className="block mt-2 text-blue-600 font-medium">
                Note: This evaluation is optional for lecturers and primarily
                designed for students.
              </span>
            )}
          </p>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {questions.map((question, index) => (
                <FormField
                  key={question.id}
                  control={form.control}
                  name={`answers.${index}`}
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-base">
                        {index + 1}. {question.text}
                      </FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          className="flex flex-col space-y-1"
                        >
                          {question.options.map((option) => (
                            <div
                              key={option.value}
                              className="flex items-center space-x-2"
                            >
                              <RadioGroupItem
                                value={option.value}
                                id={`${question.id}-${option.value}`}
                              />
                              <label
                                htmlFor={`${question.id}-${option.value}`}
                                className="text-sm font-normal leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                              >
                                {option.label}
                              </label>
                            </div>
                          ))}
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
              <Button
                type="submit"
                className="w-full"
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting
                  ? "Submitting..."
                  : "Submit Learning Style Evaluation"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
