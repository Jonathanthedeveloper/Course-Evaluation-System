import { useQuery } from "convex/react";
import {
  BookOpen,
  FileText,
  GalleryVerticalEnd,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Users,
  UserCheck,
  ClipboardList,
  LogOutIcon,
} from "lucide-react";
import type * as React from "react";
import { NavLink } from "react-router-dom";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { api } from "@/convex/_generated/api";
import { useSystemSettings } from "@/providers/SystemSettingsProvider";
import { Button } from "../ui/button";

type SidebarLink = {
  url: string;
  title: string;
  icon?: React.ReactNode;
  role: ("student" | "lecturer" | "admin" | undefined)[];
};

const links: SidebarLink[] = [
  {
    url: "/app",
    title: "Dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
    role: ["student"],
  },
  {
    url: "/app/lecturer-dashboard",
    title: "Dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
    role: ["lecturer"],
  },
  {
    url: "/app/analytics",
    title: "Dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
    role: ["admin"],
  },
  {
    url: "/app/evaluate-learning-style",
    title: "Learning Style Quiz",
    icon: <FileText className="h-4 w-4" />,
    role: ["student", "lecturer"],
  },
  {
    url: "/app/evaluate-course",
    title: "Evaluate Course",
    icon: <ClipboardList className="h-4 w-4" />,
    role: ["student"],
  },
  {
    url: "/app/forum",
    title: "Discussion Forums",
    icon: <MessageSquare className="h-4 w-4" />,
    role: ["student", "lecturer"],
  },
  {
    url: "/app/manage-users",
    title: "Manage Users",
    icon: <Users className="h-4 w-4" />,
    role: ["admin"],
  },
  {
    url: "/app/manage-courses",
    title: "Manage Courses",
    icon: <BookOpen className="h-4 w-4" />,
    role: ["admin"],
  },
  {
    url: "/app/course-assignment",
    title: "Course Assignment",
    icon: <UserCheck className="h-4 w-4" />,
    role: ["admin"],
  },
  {
    url: "/app/settings",
    title: "System Settings",
    icon: <Settings className="h-4 w-4" />,
    role: ["admin"],
  },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const user = useQuery(api.queries.getCurrentUser);
  const { signOut } = useAuthActions();
  const settings = useSystemSettings();

  // Filter links based on user role
  const filteredLinks = links.filter(
    (link) => user?.role && link.role.includes(user.role)
  );

  return (
    <Sidebar variant="sidebar" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <NavLink to="/app">
                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <GalleryVerticalEnd className="size-4" />
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="font-medium">
                    {settings?.systemName ?? "Course Evaluation"}
                  </span>
                </div>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {filteredLinks.map((link) => (
              <SidebarMenuItem key={link.url}>
                <SidebarMenuButton asChild>
                  <NavLink
                    end
                    to={link.url}
                    className="[&.active]:bg-primary [&.active]:text-primary-foreground"
                  >
                    {link.icon}
                    <span>{link.title}</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <Button variant="outline" onClick={() => signOut()}>
          <LogOutIcon />
          Logout
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
