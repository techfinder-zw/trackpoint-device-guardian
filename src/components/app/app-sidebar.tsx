import { Link, useRouterState } from "@tanstack/react-router";
import { Activity, Bell, FileBarChart, Hexagon, History, LayoutDashboard, MapPinned, Settings, ShieldCheck, Smartphone, Radar } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar";

const groups = [
  { label: "Monitor", items: [
    { title: "Overview", url: "/", icon: LayoutDashboard },
    { title: "Live Tracking", url: "/live", icon: MapPinned },
    { title: "Location History", url: "/history", icon: History },
  ] },
  { label: "Devices", items: [
    { title: "Devices", url: "/devices", icon: Smartphone },
    { title: "Device Health", url: "/health", icon: Activity },
    { title: "Security Centre", url: "/security", icon: ShieldCheck },
    { title: "Geofences", url: "/geofences", icon: Hexagon },
  ] },
  { label: "Account", items: [
    { title: "Notifications", url: "/notifications", icon: Bell },
    { title: "Reports", url: "/reports", icon: FileBarChart },
    { title: "Settings", url: "/settings", icon: Settings },
  ] },
] as const;

export function AppSidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <Link to="/" className="flex items-center gap-2.5 px-1 py-1.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Radar className="h-4.5 w-4.5" /></span>
          <span className="truncate text-base font-semibold tracking-tight group-data-[collapsible=icon]:hidden">TrackPoint</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((g) => (
          <SidebarGroup key={g.label}>
            <SidebarGroupLabel>{g.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={path === item.url} tooltip={item.title}>
                      <Link to={item.url}><item.icon /><span>{item.title}</span></Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <p className="px-2 text-[11px] text-muted-foreground group-data-[collapsible=icon]:hidden">Private owner dashboard · v0.1</p>
      </SidebarFooter>
    </Sidebar>
  );
}
