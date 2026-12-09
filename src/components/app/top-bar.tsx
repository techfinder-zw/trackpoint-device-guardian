import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bell, Search } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { devicesQuery, notificationsQuery } from "@/lib/data/queries";
import { useSelectedDevice } from "./device-context";
import { DemoBadge, StatusDot } from "./bits";
import { useOnline } from "./use-online";

export function TopBar() {
  const { deviceId, setDeviceId } = useSelectedDevice();
  const devices = useQuery(devicesQuery);
  const notes = useQuery(notificationsQuery);
  const unread = notes.data?.filter((n) => !n.read).length ?? 0;
  const online = useOnline();

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur">
      <SidebarTrigger />
      <div className="hidden min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-muted-foreground md:flex md:max-w-xs">
        <Search className="h-4 w-4 shrink-0" /><span className="truncate">Search devices, places…</span>
      </div>
      <div className="flex-1" />
      <DemoBadge />
      <span className={`hidden items-center gap-1.5 text-xs sm:inline-flex ${online ? "text-success" : "text-warning"}`}>
        <StatusDot status={online ? "online" : "offline"} />{online ? "Connected" : "Offline"}
      </span>
      <Select value={deviceId} onValueChange={setDeviceId} disabled={!devices.data}>
        <SelectTrigger className="w-48 bg-card" aria-label="Select device">
          <SelectValue placeholder={devices.isError ? "Devices unavailable" : "Loading devices…"} />
        </SelectTrigger>
        <SelectContent>
          {devices.data?.map((d) => (
            <SelectItem key={d.id} value={d.id}><span className="flex items-center gap-2"><StatusDot status={d.status} />{d.name}</span></SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Link to="/notifications" className="relative rounded-lg p-2 hover:bg-accent" aria-label="Notifications">
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">{unread}</span>}
      </Link>
      <Avatar className="h-8 w-8"><AvatarFallback className="bg-primary/15 text-xs font-semibold text-primary">OW</AvatarFallback></Avatar>
    </header>
  );
}
