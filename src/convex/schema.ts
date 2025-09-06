import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  ...authTables,

  users: defineTable({
    // Default fields from authTables
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),

    // Extension
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    role: v.optional(
      v.union(v.literal("student"), v.literal("lecturer"), v.literal("admin"))
    ),
    matricNumber: v.optional(v.string()),
    department: v.optional(v.string()),
    level: v.optional(v.string()),
  }).index("email", ["email"]),

  courses: defineTable({
    title: v.string(),
    code: v.string(),
    lecturerId: v.optional(v.id("users")),
    outline: v.string(),
  })
    .index("by_code", ["code"])
    .index("by_lecturer", ["lecturerId"]),

  learningStyles: defineTable({
    userId: v.id("users"),
    style: v.union(
      v.literal("visual"),
      v.literal("auditory"),
      v.literal("kinesthetic"),
      v.literal("other")
    ),
    score: v.number(),
    details: v.object({
      visualScore: v.number(),
      auditoryScore: v.number(),
      kinestheticScore: v.number(),
    }),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  evaluations: defineTable({
    userId: v.id("users"),
    courseId: v.id("courses"),
    ratings: v.object({
      contentQuality: v.number(),
      pacing: v.number(),
      relevance: v.number(),
      overall: v.number(),
    }),
    comments: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_course", ["courseId"])
    .index("by_user", ["userId"]),

  // System settings table stores a single row with global configuration
  systemSettings: defineTable({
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
    createdAt: v.number(),
    updatedAt: v.optional(v.number()),
  }),

  forumPosts: defineTable({
    courseId: v.id("courses"),
    userId: v.id("users"),
    title: v.optional(v.string()),
    message: v.string(),
    parentId: v.optional(v.id("forumPosts")),
    depth: v.number(), // For thread hierarchy (0 for top-level, 1+ for replies)
    createdAt: v.number(),
  })
    .index("by_course", ["courseId"])
    .index("by_parent", ["parentId"])
    .searchIndex("title", {
      searchField: "title",
      filterFields: ["courseId"],
    })
    .searchIndex("message", {
      searchField: "message",
      filterFields: ["courseId"],
    }),

  registrations: defineTable({
    userId: v.id("users"),
    courseId: v.id("courses"),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_course", ["courseId"])
    .index("by_user_course", ["userId", "courseId"]), // Unique index for user-course pair
});
