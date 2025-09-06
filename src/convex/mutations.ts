import { v } from "convex/values";
import { mutation } from "./_generated/server";

// Map answers (A-D) to category scores and compute dominant style on the server
function scoreLearningStyle(answers: string[]): {
  style: "visual" | "auditory" | "kinesthetic" | "other";
  score: number;
  details: {
    visualScore: number;
    auditoryScore: number;
    kinestheticScore: number;
  };
} {
  // Scoring system: A = Read/Write, B = Visual, C = Kinesthetic, D = Auditory
  let readWriteScore = 0;
  let visualScore = 0;
  let kinestheticScore = 0;
  let auditoryScore = 0;

  answers.forEach((answer) => {
    switch (answer) {
      case "A":
        readWriteScore += 1;
        break;
      case "B":
        visualScore += 1;
        break;
      case "C":
        kinestheticScore += 1;
        break;
      case "D":
        auditoryScore += 1;
        break;
    }
  });

  // Determine dominant learning style
  const scores = [
    { style: "visual" as const, score: visualScore },
    { style: "auditory" as const, score: auditoryScore },
    { style: "kinesthetic" as const, score: kinestheticScore },
  ];

  // Sort by score (highest first)
  scores.sort((a, b) => b.score - a.score);

  // If there's a clear winner (at least 2 points difference), use that
  // Otherwise, default to visual if tied
  const dominantStyle =
    scores[0].score > scores[1].score ? scores[0].style : "visual";

  return {
    style: dominantStyle,
    score: scores[0].score,
    details: {
      visualScore,
      auditoryScore,
      kinestheticScore,
    },
  };
}

export const submitLearningStyle = mutation({
  args: {
    studentId: v.id("users"),
    answers: v.array(
      v.union(v.literal("A"), v.literal("B"), v.literal("C"), v.literal("D"))
    ),
  },
  handler: async (ctx, args) => {
    const computed = scoreLearningStyle(args.answers);
    await ctx.db.insert("learningStyles", {
      userId: args.studentId,
      style: computed.style,
      score: computed.score,
      details: computed.details,
      createdAt: Date.now(),
    });
  },
});

export const submitEvaluation = mutation({
  args: {
    courseId: v.id("courses"),
    studentId: v.id("users"),
    ratings: v.object({
      contentQuality: v.number(),
      pacing: v.number(),
      relevance: v.number(),
      overall: v.number(),
    }),
    comments: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("evaluations", {
      courseId: args.courseId,
      userId: args.studentId,
      ratings: args.ratings,
      comments: args.comments,
      createdAt: Date.now(),
    });
  },
});

export const createForumPost = mutation({
  args: {
    courseId: v.id("courses"),
    userId: v.id("users"),
    title: v.optional(v.string()),
    message: v.string(),
    parentId: v.optional(v.id("forumPosts")),
    depth: v.number(),
  },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("forumPosts", {
      ...args,
      createdAt: Date.now(),
    });
    return id;
  },
});

export const createCourse = mutation({
  args: {
    code: v.string(),
    title: v.string(),
    lecturerId: v.optional(v.id("users")),
    outline: v.string(),
  },
  handler: async (ctx, args) => {
    // Prevent duplicate course codes
    const existing = await ctx.db
      .query("courses")
      .withIndex("by_code", (q) => q.eq("code", args.code))
      .first();
    if (existing) throw new Error("A course with this code already exists.");

    const id = await ctx.db.insert("courses", args);
    return id;
  },
});

export const evaluateCourse = mutation({
  args: {},
  handler: async () => {
    // placeholder mutation left intentionally empty
  },
});

export const deleteCourse = mutation({
  args: { courseId: v.id("courses") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.courseId);
  },
});

export const deleteUser = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.userId);
  },
});

export const registerCourse = mutation({
  args: { userId: v.id("users"), courseId: v.id("courses") },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("registrations")
      .withIndex("by_user_course", (q) =>
        q.eq("userId", args.userId).eq("courseId", args.courseId)
      )
      .first();

    if (!existing) {
      // Fetch system settings to know the max allowed registrations
      const settingsRows = await ctx.db.query("systemSettings").collect();
      const maxAllowed = settingsRows?.[0]?.maxCourseRegistrations ?? 8;

      // Count current registrations for this user
      const currentRegs = await ctx.db
        .query("registrations")
        .withIndex("by_user", (q) => q.eq("userId", args.userId))
        .collect();

      if (currentRegs.length >= maxAllowed) {
        throw new Error(
          `Maximum course registrations reached (${maxAllowed}). Unregister a course before adding another.`
        );
      }

      await ctx.db.insert("registrations", {
        userId: args.userId,
        courseId: args.courseId,
        createdAt: Date.now(),
      });
    }
  },
});

export const unregisterCourse = mutation({
  args: { userId: v.id("users"), courseId: v.id("courses") },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("registrations")
      .withIndex("by_user_course", (q) =>
        q.eq("userId", args.userId).eq("courseId", args.courseId)
      )
      .first();
    if (existing) {
      await ctx.db.delete(existing._id);
    }
  },
});

export const updateUser = mutation({
  args: {
    userId: v.id("users"),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    name: v.optional(v.string()),
    matricNumber: v.optional(v.string()),
    department: v.optional(v.string()),
    level: v.optional(v.string()),
    role: v.optional(
      v.union(v.literal("student"), v.literal("lecturer"), v.literal("admin"))
    ),
  },
  handler: async (ctx, args) => {
    const { userId, ...rest } = args;
    const update: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(rest)) {
      if (value !== undefined) update[key] = value;
    }
    if (Object.keys(update).length === 0) return;
    await ctx.db.patch(userId, update);
  },
});

export const createUser = mutation({
  args: {
    email: v.string(),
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
    // This creates a user profile row in users table. Password setup should be handled via auth flow separately.
    const existing = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", args.email))
      .first();
    if (existing) throw new Error("User with this email already exists.");
    const { email, ...rest } = args;
    await ctx.db.insert("users", { email, ...rest });
  },
});

export const assignLecturerToCourse = mutation({
  args: { courseId: v.id("courses"), lecturerId: v.id("users") },
  handler: async (ctx, args) => {
    const lecturer = await ctx.db.get(args.lecturerId);
    if (!lecturer || lecturer.role !== "lecturer") {
      throw new Error("Invalid lecturer selected");
    }

    await ctx.db.patch(args.courseId, {
      lecturerId: args.lecturerId,
    });
  },
});

export const updateCourse = mutation({
  args: {
    courseId: v.id("courses"),
    title: v.optional(v.string()),
    code: v.optional(v.string()),
    outline: v.optional(v.string()),
    lecturerId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const { courseId, ...updates } = args;
    const updateData: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(updates)) {
      if (value !== undefined) updateData[key] = value;
    }

    if (Object.keys(updateData).length > 0) {
      await ctx.db.patch(courseId, updateData);
    }
  },
});

export const deleteEvaluation = mutation({
  args: { evaluationId: v.id("evaluations") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.evaluationId);
  },
});

export const deleteForumPost = mutation({
  args: { postId: v.id("forumPosts") },
  handler: async (ctx, args) => {
    // Delete the post and all its replies
    const post = await ctx.db.get(args.postId);
    if (!post) return;

    // Find all replies to this post
    const replies = await ctx.db
      .query("forumPosts")
      .withIndex("by_parent", (q) => q.eq("parentId", args.postId))
      .collect();

    // Delete all replies first
    for (const reply of replies) {
      await ctx.db.delete(reply._id);
    }

    // Delete the main post
    await ctx.db.delete(args.postId);
  },
});

export const upsertSystemSettings = mutation({
  args: {
    systemName: v.string(),
    institutionName: v.string(),
    semesterName: v.string(),
    maxCourseRegistrations: v.number(),
    enableGuestAccess: v.boolean(),
    maintenanceMode: v.boolean(),
    systemMessage: v.optional(v.string()),
    notificationSettings: v.object({
      emailNotifications: v.boolean(),
      forumNotifications: v.boolean(),
      evaluationReminders: v.boolean(),
      registrationNotifications: v.boolean(),
    }),
  },
  handler: async (ctx, args) => {
    const rows = await ctx.db.query("systemSettings").collect();
    const now = Date.now();
    if (rows.length === 0) {
      await ctx.db.insert("systemSettings", { ...args, createdAt: now });
    } else {
      const id = rows[0]._id;
      await ctx.db.patch(id, { ...args, updatedAt: now });
    }
  },
});
