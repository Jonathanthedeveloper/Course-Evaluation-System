import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { query } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";

export const profile = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    return ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("_id"), userId))
      .first();
  },
});

export const getCurrentUser = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    return ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("_id"), userId))
      .first();
  },
});

export const getCourses = query({
  handler: async (ctx) => ctx.db.query("courses").collect(),
});

export const getCourseById = query({
  args: { courseId: v.id("courses") },
  handler: async (ctx, args) => ctx.db.get(args.courseId),
});

export const getUsers = query({
  handler: async (ctx) => ctx.db.query("users").collect(),
});

export const getForumPosts = query({
  args: {
    paginationOpts: paginationOptsValidator,
    courseId: v.id("courses"),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.search && args.search.trim().length > 0) {
      const forumPostsByTitle = ctx.db
        .query("forumPosts")
        .withSearchIndex("title", (q) =>
          q.search("title", args.search!).eq("courseId", args.courseId)
        )
        .paginate(args.paginationOpts);

      const forumPostsByMessage = ctx.db
        .query("forumPosts")
        .withSearchIndex("message", (q) =>
          q.search("message", args.search!).eq("courseId", args.courseId)
        )
        .paginate(args.paginationOpts);

      // Combine results, deduplicating by _id
      const combinedPostsMap: Map<string, any> = new Map();

      const [byTitle, byMessage] = await Promise.all([
        forumPostsByTitle,
        forumPostsByMessage,
      ]);

      for (const post of byTitle.page) {
        combinedPostsMap.set(post._id, post);
      }
      for (const post of byMessage.page) {
        combinedPostsMap.set(post._id, post);
      }

      const combinedPosts = Array.from(combinedPostsMap.values());

      // Augment with userName
      const mapped = await Promise.all(
        combinedPosts.map(async (post: any) => {
          const user = await ctx.db.get(post.userId);
          return {
            ...post,
            userName:
              user &&
              "firstName" in user &&
              "lastName" in user &&
              (user.firstName || user.lastName)
                ? `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
                  "Unknown"
                : "Unknown",
          };
        })
      );

      return {
        ...forumPostsByMessage,
        ...forumPostsByTitle,
        page: mapped,
      };
    }

    let posts = await ctx.db
      .query("forumPosts")
      .withIndex("by_course", (q) => q.eq("courseId", args.courseId))
      .order("desc")
      .paginate(args.paginationOpts);

    const mapped = await Promise.all(
      posts.page.map(async (post: any) => {
        const user = await ctx.db.get(post.userId);
        return {
          ...post,
          userName:
            user &&
            "firstName" in user &&
            "lastName" in user &&
            (user.firstName || user.lastName)
              ? `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
                "Unknown"
              : "Unknown",
        };
      })
    );

    return {
      ...posts,
      page: mapped,
    };
  },
});

export const getEvaluations = query({
  handler: async (ctx) => {
    const evaluations = await ctx.db.query("evaluations").collect();
    return Promise.all(
      evaluations.map(async (evaluation) => ({
        ...evaluation,
        userName: (await ctx.db.get(evaluation.userId))?.name || "Unknown",
        courseTitle:
          (await ctx.db.get(evaluation.courseId))?.title || "Unknown Course",
      }))
    );
  },
});

export const getRegisteredCourses = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const registrations = await ctx.db
      .query("registrations")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const coursePromises = registrations.map(async (reg) => {
      const course = await ctx.db.get(reg.courseId);
      return course;
    });

    const courses = await Promise.all(coursePromises);
    return courses.filter(Boolean); // Filter out nulls if a course was deleted
  },
});

export const getCoursesByLecturer = query({
  args: { lecturerId: v.id("users") },
  handler: async (ctx, args) => {
    return ctx.db
      .query("courses")
      .withIndex("by_lecturer", (q) => q.eq("lecturerId", args.lecturerId))
      .collect();
  },
});

export const getAnalytics = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const user = await ctx.db.get(userId);
    if (!user || user.role !== "admin") return null;

    // Get total counts
    const totalUsers = await ctx.db.query("users").collect();
    const totalCourses = await ctx.db.query("courses").collect();
    const totalEvaluations = await ctx.db.query("evaluations").collect();
    const totalRegistrations = await ctx.db.query("registrations").collect();
    const totalForumPosts = await ctx.db.query("forumPosts").collect();

    // Get users by role
    const students = totalUsers.filter((u) => u.role === "student");
    const lecturers = totalUsers.filter((u) => u.role === "lecturer");
    const admins = totalUsers.filter((u) => u.role === "admin");

    // Calculate average ratings
    const avgRatings = totalEvaluations.reduce(
      (acc, evaluation) => {
        acc.contentQuality += evaluation.ratings.contentQuality;
        acc.pacing += evaluation.ratings.pacing;
        acc.relevance += evaluation.ratings.relevance;
        acc.overall += evaluation.ratings.overall;
        return acc;
      },
      { contentQuality: 0, pacing: 0, relevance: 0, overall: 0 }
    );

    if (totalEvaluations.length > 0) {
      avgRatings.contentQuality /= totalEvaluations.length;
      avgRatings.pacing /= totalEvaluations.length;
      avgRatings.relevance /= totalEvaluations.length;
      avgRatings.overall /= totalEvaluations.length;
    }

    // Course registration statistics
    const courseStats = await Promise.all(
      totalCourses.map(async (course) => {
        const registrations = await ctx.db
          .query("registrations")
          .withIndex("by_course", (q) => q.eq("courseId", course._id))
          .collect();

        const evaluations = await ctx.db
          .query("evaluations")
          .withIndex("by_course", (q) => q.eq("courseId", course._id))
          .collect();

        let lecturer;

        if (course.lecturerId) lecturer = await ctx.db.get(course.lecturerId);

        return {
          courseId: course._id,
          courseTitle: course.title,
          courseCode: course.code,
          lecturerName: lecturer?.name || "Unknown",
          registeredStudents: registrations.length,
          evaluationsCount: evaluations.length,
          averageRating:
            evaluations.length > 0
              ? evaluations.reduce(
                  (sum, evaluation) => sum + evaluation.ratings.overall,
                  0
                ) / evaluations.length
              : 0,
        };
      })
    );

    return {
      overview: {
        totalUsers: totalUsers.length,
        totalStudents: students.length,
        totalLecturers: lecturers.length,
        totalAdmins: admins.length,
        totalCourses: totalCourses.length,
        totalEvaluations: totalEvaluations.length,
        totalRegistrations: totalRegistrations.length,
        totalForumPosts: totalForumPosts.length,
      },
      averageRatings: avgRatings,
      courseStatistics: courseStats,
    };
  },
});

export const getUnassignedCourses = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const user = await ctx.db.get(userId);
    if (!user || user.role !== "admin") return [];

    const courses = await ctx.db.query("courses").collect();
    const unassigned = [];

    for (const course of courses) {
      if (!course.lecturerId) {
        unassigned.push(course);
        continue;
      }
      const lecturer = await ctx.db.get(course.lecturerId);
      if (!lecturer) {
        unassigned.push(course);
      }
    }

    return unassigned;
  },
});

export const getLecturers = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const user = await ctx.db.get(userId);
    if (!user || user.role !== "admin") return [];

    return ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("role"), "lecturer"))
      .collect();
  },
});

export const getCourseRegistrations = query({
  args: { courseId: v.id("courses") },
  handler: async (ctx, args) => {
    const registrations = await ctx.db
      .query("registrations")
      .withIndex("by_course", (q) => q.eq("courseId", args.courseId))
      .collect();

    return Promise.all(
      registrations.map(async (reg) => {
        const user = await ctx.db.get(reg.userId);
        return {
          ...reg,
          userName: user?.name || "Unknown",
          userEmail: user?.email || "Unknown",
          matricNumber: user?.matricNumber || "N/A",
        };
      })
    );
  },
});

export const getEvaluationsByLecturer = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const user = await ctx.db.get(userId);
    if (!user || user.role !== "lecturer") return [];

    const courses = await ctx.db
      .query("courses")
      .withIndex("by_lecturer", (q) => q.eq("lecturerId", userId))
      .collect();

    const courseIds = courses.map((c) => c._id);
    const evaluations = await ctx.db.query("evaluations").collect();

    const lecturerEvaluations = evaluations.filter((evaluation) =>
      courseIds.includes(evaluation.courseId)
    );

    return Promise.all(
      lecturerEvaluations.map(async (evaluation) => {
        const course = courses.find((c) => c._id === evaluation.courseId);
        const student = await ctx.db.get(evaluation.userId);

        return {
          ...evaluation,
          courseName: course?.title || "Unknown Course",
          courseCode: course?.code || "Unknown",
          studentName: student?.name || "Anonymous",
        };
      })
    );
  },
});

export const getSystemSettings = query({
  handler: async (ctx) => {
    // Return the first (and only) system settings row if present
    const rows = await ctx.db.query("systemSettings").collect();
    return rows.length > 0 ? rows[0] : null;
  },
});
