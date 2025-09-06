import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { useMemo, useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Loader2 } from "lucide-react";

type ForumPost = {
  _id: Id<"forumPosts">;
  courseId: Id<"courses">;
  userId: Id<"users">;
  title?: string;
  message: string;
  parentId?: Id<"forumPosts"> | null;
  depth: number;
  createdAt: number;
  userName: string;
  optimistic?: boolean;
};

const postSchema = z.object({
  title: z.string().min(1, "Title is required"),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

const replySchema = z.object({
  message: z.string().min(1, "Reply cannot be empty"),
});

type PostFormData = z.infer<typeof postSchema>;
type ReplyFormData = z.infer<typeof replySchema>;

export default function CourseForumPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const user = useQuery(api.queries.getCurrentUser);
  const course = useQuery(
    api.queries.getCourseById,
    courseId ? { courseId: courseId as Id<"courses"> } : "skip"
  );

  const createPost = useMutation(api.mutations.createForumPost);

  const { results, status, loadMore } = usePaginatedQuery(
    api.queries.getForumPosts,
    { courseId: courseId as Id<"courses"> },
    { initialNumItems: 5 }
  );

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // IntersectionObserver to auto-load more when sentinel is visible
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && status === "CanLoadMore") {
          loadMore(5);
        }
      });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [status, loadMore]);

  // Local optimistic posts state to show new posts immediately
  const [optimisticPosts, setOptimisticPosts] = useState<ForumPost[]>([]);

  const [replyingTo, setReplyingTo] = useState<Id<"forumPosts"> | null>(null);
  const [showNewPost, setShowNewPost] = useState(false);

  const form = useForm<PostFormData>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      title: "",
      message: "",
    },
  });

  const replyForm = useForm<ReplyFormData>({
    resolver: zodResolver(replySchema),
    defaultValues: {
      message: "",
    },
  });

  const onSubmit = async (data: PostFormData) => {
    if (!user || !courseId) return;
    try {
      // Optimistic UI: create temporary post
      const tempId = `temp-${Date.now()}` as Id<"forumPosts">;
      const tempPost: ForumPost = {
        _id: tempId,
        courseId: courseId as Id<"courses">,
        userId: user._id,
        title: data.title,
        message: data.message,
        depth: 0,
        parentId: null,
        createdAt: Date.now(),
        userName: user.name || "You",
        optimistic: true,
      };
      setOptimisticPosts((p) => [tempPost, ...p]);

      await createPost({
        courseId: courseId as Id<"courses">,
        userId: user._id,
        title: data.title,
        message: data.message,
        depth: 0,
      });

      // Replace optimistic post id with real id
      setOptimisticPosts((p) => p.filter((pp) => pp._id !== tempId));

      toast.success("Post created successfully!", { duration: 5000 });
      form.reset();
      setShowNewPost(false);
    } catch (error) {
      // remove optimistic post on error
      setOptimisticPosts((p) => p.filter((pp) => !pp.optimistic));
      toast.error("Failed to create post.", {
        description: error instanceof Error ? error.message : "Unknown error",
        duration: 5000,
      });
    }
  };

  const onReply = async (data: ReplyFormData) => {
    if (!user || !courseId || !replyingTo) return;
    try {
      // optimistic reply
      const tempId = `temp-${Date.now()}` as Id<"forumPosts">;
      const tempReply: ForumPost = {
        _id: tempId,
        courseId: courseId as Id<"courses">,
        userId: user._id,
        message: data.message,
        depth: 1,
        parentId: replyingTo,
        createdAt: Date.now(),
        userName: user.name || "You",
        optimistic: true,
      };
      setOptimisticPosts((p) => [tempReply, ...p]);

      await createPost({
        courseId: courseId as Id<"courses">,
        userId: user._id,
        message: data.message,
        parentId: replyingTo,
        depth: 1,
      });

      setOptimisticPosts((p) => p.filter((pp) => pp._id !== tempId));
      toast.success("Reply posted successfully!", { duration: 5000 });
      replyForm.reset();
      setReplyingTo(null);
    } catch (error) {
      setOptimisticPosts((p) => p.filter((pp) => !pp.optimistic));
      toast.error("Failed to post reply.", {
        description: error instanceof Error ? error.message : "Unknown error",
        duration: 5000,
      });
    }
  };

  const missingCourse = !course || !courseId;

  // Organize posts and replies
  // Combine server posts with optimistic local posts
  const combinedPosts = useMemo(() => {
    return [...optimisticPosts, ...results];
  }, [results, optimisticPosts]);

  const topLevelPosts = combinedPosts.filter((post) => post.depth === 0) || [];
  const replies = combinedPosts.filter((post) => post.depth > 0) || [];

  const getPostReplies = (postId: Id<"forumPosts">) => {
    return replies.filter((reply) => reply.parentId === postId);
  };

  if (missingCourse) {
    return <div className="container mx-auto p-4">Course not found.</div>;
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="container mx-auto p-4 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Discussion Forum</h1>
          <p className="text-muted-foreground">
            {course.title} ({course.code})
          </p>
        </div>
        <Button onClick={() => setShowNewPost(!showNewPost)}>
          {showNewPost ? "Cancel" : "New Discussion"}
        </Button>
      </div>

      {/* New Post Form */}
      {showNewPost && (
        <Card>
          <CardHeader>
            <CardTitle>Start a New Discussion</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Discussion Title</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="What would you like to discuss?"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Message</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Share your thoughts, ask questions, or start a discussion..."
                          className="min-h-[120px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex gap-2">
                  <Button type="submit" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting
                      ? "Posting..."
                      : "Post Discussion"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowNewPost(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {/* Posts List */}
      <div className="space-y-6">
        {combinedPosts.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <p className="text-muted-foreground">No discussions yet.</p>
              <p className="text-sm text-muted-foreground mt-2">
                Be the first to start a discussion!
              </p>
            </CardContent>
          </Card>
        ) : (
          topLevelPosts.map((post) => {
            const postReplies = getPostReplies(post._id);
            return (
              <Card key={post._id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">
                        {post.title || "Discussion"}
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline">{post.userName}</Badge>
                        <span className="text-sm text-muted-foreground">
                          {formatDate(post.createdAt)}
                        </span>
                        {user?.role === "lecturer" && (
                          <Badge variant="secondary">Lecturer</Badge>
                        )}
                      </div>
                    </div>
                    <Badge variant="secondary">
                      {postReplies.length} replies
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="whitespace-pre-wrap">{post.message}</p>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setReplyingTo(post._id)}
                    >
                      Reply
                    </Button>
                    {/* Allow reply-to-reply: toggle nested reply input */}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setReplyingTo(post._id)}
                    >
                      Reply to Thread
                    </Button>
                  </div>

                  {/* Reply Form */}
                  {replyingTo === post._id && (
                    <Card className="bg-muted/50">
                      <CardContent className="pt-4">
                        <Form {...replyForm}>
                          <form
                            onSubmit={replyForm.handleSubmit(onReply)}
                            className="space-y-4"
                          >
                            <FormField
                              control={replyForm.control}
                              name="message"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Your Reply</FormLabel>
                                  <FormControl>
                                    <Textarea
                                      placeholder="Write your reply..."
                                      className="min-h-[80px]"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <div className="flex gap-2">
                              <Button
                                type="submit"
                                size="sm"
                                disabled={replyForm.formState.isSubmitting}
                              >
                                {replyForm.formState.isSubmitting
                                  ? "Posting..."
                                  : "Post Reply"}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setReplyingTo(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          </form>
                        </Form>
                      </CardContent>
                    </Card>
                  )}

                  {/* Replies */}
                  {postReplies.length > 0 && (
                    <div className="space-y-3 border-l-2 border-muted pl-4 ml-4">
                      {postReplies.map((reply) => (
                        <div
                          key={reply._id}
                          className={`p-3 rounded-lg ${reply.optimistic ? "opacity-80 italic" : "bg-muted/30"}`}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="text-xs">
                              {reply.userName}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(reply.createdAt)}
                            </span>
                            {user?.role === "lecturer" && (
                              <Badge variant="secondary" className="text-xs">
                                Lecturer
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm whitespace-pre-wrap">
                            {reply.message}
                          </p>

                          {/* Nested replies (depth 2+) - render inline if present */}
                          {replies
                            .filter((r) => r.parentId === reply._id)
                            .map((nested) => (
                              <div
                                key={nested._id}
                                className="mt-3 ml-4 border-l-2 pl-3"
                              >
                                <div className="flex items-center gap-2 mb-1">
                                  <Badge variant="outline" className="text-xs">
                                    {nested.userName}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {formatDate(nested.createdAt)}
                                  </span>
                                </div>
                                <p className="text-sm whitespace-pre-wrap">
                                  {nested.message}
                                </p>
                              </div>
                            ))}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
      {/* Infinite scroll sentinel */}
      <div ref={sentinelRef} className="h-8 flex items-center justify-center">
        {status === "LoadingMore" ? (
          <Loader2 className="animate-spin" />
        ) : (
          <span className="text-sm text-muted-foreground">No more posts</span>
        )}
      </div>
    </div>
  );
}
