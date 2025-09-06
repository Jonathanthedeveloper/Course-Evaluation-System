import { useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/convex/_generated/api";

export default function ForumListPage() {
  const user = useQuery(api.queries.getCurrentUser);
  const courses = useQuery(api.queries.getCourses);
  const registeredCourses = useQuery(api.queries.getRegisteredCourses);

  if (!user) {
    return (
      <div className="container mx-auto p-4">
        Please log in to access the discussion forums.
      </div>
    );
  }

  // Determine which courses the user can access
  let accessibleCourses: Array<NonNullable<typeof courses>[0]> = [];

  if (user.role === "admin") {
    accessibleCourses = courses || [];
  } else if (user.role === "lecturer") {
    accessibleCourses =
      courses?.filter((course) => course.lecturerId === user._id) || [];
  } else if (user.role === "student") {
    accessibleCourses = (registeredCourses?.filter(
      (course) => course !== null
    ) || []) as Array<NonNullable<typeof courses>[0]>;
  }

  return (
    <div className="container mx-auto p-4 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Discussion Forums</h1>
          <p className="text-muted-foreground">
            Join course discussions and engage with peers and lecturers
          </p>
        </div>
        <Badge variant="outline">{user.role}</Badge>
      </div>

      {accessibleCourses.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground">
              {user.role === "student"
                ? "You haven't registered for any courses yet."
                : user.role === "lecturer"
                  ? "You haven't been assigned to any courses yet."
                  : "No courses available."}
            </p>
            {user.role === "student" && (
              <Button asChild className="mt-4">
                <Link to="/app">Go to Dashboard to register for courses</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accessibleCourses.map((course) => (
            <Card
              key={course._id}
              className="hover:shadow-lg transition-shadow"
            >
              <CardHeader>
                <CardTitle className="text-lg">{course.title}</CardTitle>
                <p className="text-sm text-muted-foreground">{course.code}</p>
              </CardHeader>
              <CardContent>
                <p className="text-sm mb-4 line-clamp-3">{course.outline}</p>
                <Button asChild className="w-full">
                  <Link to={`/app/forum/${course._id}`}>Join Discussion</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {user.role === "student" && (
        <Card>
          <CardHeader>
            <CardTitle>Forum Guidelines</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <ul className="space-y-2">
              <li>• Be respectful and professional in all discussions</li>
              <li>
                • Stay on topic and contribute meaningfully to discussions
              </li>
              <li>• Use clear and descriptive titles for new discussions</li>
              <li>• Search existing discussions before creating new ones</li>
              <li>• Ask questions and help your peers learn</li>
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
