import { useMutation, useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

function RegisterToggle({
	courseId,
	registered = false,
}: {
	courseId: Id<"courses">;
	registered?: boolean;
}) {
	const user = useQuery(api.queries.getCurrentUser);
	const registerCourse = useMutation(api.mutations.registerCourse);
	const unregisterCourse = useMutation(api.mutations.unregisterCourse);

	if (!user) {
		return null;
	}

	return registered ? (
		<Button
			size="sm"
			variant="secondary"
			onClick={() => unregisterCourse({ userId: user._id, courseId })}
		>
			Unregister
		</Button>
	) : (
		<Button
			size="sm"
			onClick={() => registerCourse({ userId: user._id, courseId })}
		>
			Register
		</Button>
	);
}

export function StudentDashboard() {
	const user = useQuery(api.queries.getCurrentUser);
	const courses = useQuery(api.queries.getCourses);
	const registeredCourses = useQuery(api.queries.getRegisteredCourses);

	if (!user || user.role !== "student") {
		return (
			<div className="container mx-auto p-4">
				Access denied. Student access required.
			</div>
		);
	}

	// Filter courses by student level (simplified logic - in real app you'd have more sophisticated filtering)
	const relevantCourses = courses || [];

	const isRegistered = (courseId: Id<"courses">) => {
		return (
			registeredCourses?.some((course) => course && course._id === courseId) ||
			false
		);
	};

	return (
		<div className="container mx-auto p-4 space-y-6">
			<div className="flex justify-between items-center">
				<div>
					<h1 className="text-3xl font-bold">Student Dashboard</h1>
					<p className="text-muted-foreground">
						Welcome back, {user.name || user.firstName || "Student"}!
					</p>
				</div>
				<div className="flex gap-2">
					<Badge variant="outline">{user.department || "Department"}</Badge>
					<Badge variant="outline">Level {user.level || "N/A"}</Badge>
				</div>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				<Card>
					<CardHeader>
						<CardTitle>Your Registered Courses</CardTitle>
					</CardHeader>
					<CardContent>
						{registeredCourses && registeredCourses.length > 0 ? (
							<div className="space-y-4">
								{registeredCourses
									.filter(
										(course): course is NonNullable<typeof course> =>
											course !== null,
									)
									.map((course) => (
										<div key={course._id} className="p-4 border rounded-lg">
											<div className="flex justify-between items-start">
												<div>
													<h3 className="font-semibold">{course.title}</h3>
													<p className="text-sm text-muted-foreground">
														{course.code}
													</p>
												</div>
												<RegisterToggle
													courseId={course._id}
													registered={true}
												/>
											</div>
											<div className="mt-3 flex gap-2">
												<Button size="sm" asChild>
													<Link
														to={`/app/evaluate-course?courseId=${course._id}`}
													>
														Evaluate Course
													</Link>
												</Button>
												<Button size="sm" variant="outline" asChild>
													<Link to={`/app/forum/${course._id}`}>
														Discussion Forum
													</Link>
												</Button>
											</div>
										</div>
									))}
							</div>
						) : (
							<p className="text-muted-foreground">
								No courses registered yet.
							</p>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Available Courses</CardTitle>
					</CardHeader>
					<CardContent>
						{relevantCourses.length > 0 ? (
							<div className="space-y-4">
								{relevantCourses.map((course) => (
									<div key={course._id} className="p-4 border rounded-lg">
										<div className="flex justify-between items-start">
											<div>
												<h3 className="font-semibold">{course.title}</h3>
												<p className="text-sm text-muted-foreground">
													{course.code}
												</p>
												<p className="text-sm mt-2 line-clamp-2">
													{course.outline}
												</p>
											</div>
											<RegisterToggle
												courseId={course._id}
												registered={isRegistered(course._id)}
											/>
										</div>
									</div>
								))}
							</div>
						) : (
							<p className="text-muted-foreground">No courses available.</p>
						)}
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Quick Actions</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
						<Button asChild className="h-20">
							<Link to="/app/evaluate-learning-style">
								<div className="text-center">
									<div className="font-semibold">Learning Style Quiz</div>
									<div className="text-sm opacity-80">
										Discover your learning preferences
									</div>
								</div>
							</Link>
						</Button>
						<Button asChild variant="outline" className="h-20">
							<Link to="/app/evaluate-course">
								<div className="text-center">
									<div className="font-semibold">Evaluate Courses</div>
									<div className="text-sm opacity-80">
										Provide feedback on course outlines
									</div>
								</div>
							</Link>
						</Button>
						<Button asChild variant="outline" className="h-20">
							<Link to="/app/forum">
								<div className="text-center">
									<div className="font-semibold">Discussion Forums</div>
									<div className="text-sm opacity-80">
										Engage with peers and lecturers
									</div>
								</div>
							</Link>
						</Button>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
