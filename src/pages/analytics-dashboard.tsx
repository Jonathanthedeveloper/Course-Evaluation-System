import { useQuery } from "convex/react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/convex/_generated/api";

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8"];

export default function AnalyticsDashboard() {
  const analytics = useQuery(api.queries.getAnalytics);
  const user = useQuery(api.queries.getCurrentUser);

  if (!user || user.role !== "admin") {
    return (
      <div className="container mx-auto p-4">
        Access denied. Admin access required.
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="container mx-auto p-4">
        <div className="text-center">Loading analytics...</div>
      </div>
    );
  }

  const userRoleData = [
    { name: "Students", value: analytics.overview.totalStudents },
    { name: "Lecturers", value: analytics.overview.totalLecturers },
    { name: "Admins", value: analytics.overview.totalAdmins },
  ];

  const ratingData = [
    {
      name: "Content Quality",
      rating: analytics.averageRatings.contentQuality.toFixed(2),
    },
    { name: "Pacing", rating: analytics.averageRatings.pacing.toFixed(2) },
    {
      name: "Relevance",
      rating: analytics.averageRatings.relevance.toFixed(2),
    },
    { name: "Overall", rating: analytics.averageRatings.overall.toFixed(2) },
  ];

  return (
    <div className="container mx-auto p-4 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics.overview.totalUsers}
            </div>
            <p className="text-xs text-muted-foreground">
              {analytics.overview.totalStudents} Students,{" "}
              {analytics.overview.totalLecturers} Lecturers
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Courses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics.overview.totalCourses}
            </div>
            <p className="text-xs text-muted-foreground">
              {analytics.overview.totalRegistrations} total registrations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Evaluations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics.overview.totalEvaluations}
            </div>
            <p className="text-xs text-muted-foreground">
              Avg: {analytics.averageRatings.overall.toFixed(1)}/5
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Forum Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics.overview.totalForumPosts}
            </div>
            <p className="text-xs text-muted-foreground">Total forum posts</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>User Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={userRoleData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`
                  }
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {userRoleData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Average Ratings</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={ratingData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 5]} />
                <Tooltip />
                <Legend />
                <Bar dataKey="rating" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Course Statistics Table */}
      <Card>
        <CardHeader>
          <CardTitle>Course Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Course</th>
                  <th className="text-left p-2">Lecturer</th>
                  <th className="text-center p-2">Registered Students</th>
                  <th className="text-center p-2">Evaluations</th>
                  <th className="text-center p-2">Avg Rating</th>
                </tr>
              </thead>
              <tbody>
                {analytics.courseStatistics.map((course) => (
                  <tr
                    key={course.courseId}
                    className="border-b hover:bg-muted/50"
                  >
                    <td className="p-2">
                      <div>
                        <div className="font-medium">{course.courseTitle}</div>
                        <div className="text-xs text-muted-foreground">
                          {course.courseCode}
                        </div>
                      </div>
                    </td>
                    <td className="p-2">{course.lecturerName}</td>
                    <td className="text-center p-2">
                      <Badge variant="secondary">
                        {course.registeredStudents}
                      </Badge>
                    </td>
                    <td className="text-center p-2">
                      <Badge
                        variant={
                          course.evaluationsCount > 0 ? "default" : "outline"
                        }
                      >
                        {course.evaluationsCount}
                      </Badge>
                    </td>
                    <td className="text-center p-2">
                      <Badge
                        variant={
                          course.averageRating >= 4
                            ? "default"
                            : course.averageRating >= 3
                              ? "secondary"
                              : "destructive"
                        }
                      >
                        {course.averageRating > 0
                          ? course.averageRating.toFixed(1)
                          : "N/A"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
