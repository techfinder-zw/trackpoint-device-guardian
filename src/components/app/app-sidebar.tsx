import { Link, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  AppWindow,
  Bell,
  FileBarChart,
  Gauge,
  Globe,
  Hexagon,
  History,
  LayoutDashboard,
  Lock,
  MapPinned,
  Radio,
  Settings,
  ShieldCheck,
  Smartphone,
  Radar,
  Sparkles,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { allows, type AccessLevel } from "@/lib/plan";
import { useAccess, PlanBadge } from "@/components/app/plan";

type NavItem = {
  title: string;
  url: string;
  icon: typeof LayoutDashboard;
  need?: AccessLevel;
};
type NavGroup = { label: string; items: NavItem[] };

const groups: NavGroup[] = [
  {
    label: "Monitor",
    items: [
      { title: "Overview", url: "/", icon: LayoutDashboard },
      { title: "Live Tracking", url: "/live", icon: MapPinned, need: "standard" },
      { title: "Location History", url: "/history", icon: History, need: "standard" },
    ],
  },
  {
    label: "Devices",
    items: [
      { title: "Devices", url: "/devices", icon: Smartphone },
      { title: "Device Health", url: "/health", icon: Activity, need: "standard" },
      { title: "Security Centre", url: "/security", icon: ShieldCheck, need: "standard" },
      { title: "Geofences", url: "/geofences", icon: Hexagon, need: "standard" },
    ],
  },
  {
    label: "Activity",
    items: [
      { title: "Installed Apps", url: "/apps", icon: AppWindow, need: "advanced" },
      { title: "Data Usage", url: "/data-usage", icon: Gauge, need: "advanced" },
      { title: "Websites", url: "/web-activity", icon: Globe, need: "advanced" },
      { title: "Real-time", url: "/realtime", icon: Radio, need: "advanced" },
    ],
  },
  {
    label: "Account",
    items: [
      { title: "Plans", url: "/plans", icon: Sparkles },
      { title: "Notifications", url: "/notifications", icon: Bell },
      { title: "Reports", url: "/reports", icon: FileBarChart, need: "standard" },
      { title: "Settings", url: "/settings", icon: Settings },
    ],
  },
];

export function AppSidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const access = useAccess();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <Link to="/" className="flex items-center gap-2.5 px-1 py-1.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Radar className="h-4.5 w-4.5" />
          </span>
          <span className="truncate text-base font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
            TrackPoint
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((g) => (
          <SidebarGroup key={g.label}>
            <SidebarGroupLabel>{g.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((item) => {
                  const locked =
                    Boolean(item.need) && !access.isPending && !allows(access.level, item.need!);
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton asChild isActive={path === item.url} tooltip={item.title}>
                        <Link to={item.url}>
                          <item.icon />
                          <span>{item.title}</span>
                          {locked && (
                            <Lock className="ml-auto h-3 w-3 text-muted-foreground group-data-[collapsible=icon]:hidden" />
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <div className="px-2 py-1 group-data-[collapsible=icon]:hidden">
          <PlanBadge />
          <p className="mt-1.5 text-[11px] text-muted-foreground">Private owner dashboard · v0.1</p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
