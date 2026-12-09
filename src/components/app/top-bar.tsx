import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bell, LogOut, Search } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { devicesQuery, notificationsQuery } from "@/lib/data/queries";
import { useSelectedDevice } from "./device-context";
import { LostModeBadge, StatusDot } from "./bits";
import { useOnline } from "./use-online";
import { useAuth } from "./auth-gate";

export function TopBar() {
  const { deviceId, setDeviceId } = useSelectedDevice();
  const devices = useQuery(devicesQuery);
  const notes = useQuery(notificationsQuery);
  const unread = notes.data?.filter((n) => !n.read).length ?? 0;
  const online = useOnline();
  const { email, signOut } = useAuth();
  const lost = devices.data?.find((d) => d.id === deviceId)?.lostMode;

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur">
      <SidebarTrigger />
      <div className="hidden min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-muted-foreground md:flex md:max-w-xs">
        <Search className="h-4 w-4 shrink-0" />
        <span className="truncate">Search devices, places…</span>
      </div>
      <div className="flex-1" />
      {lost && <LostModeBadge />}
      <span
        className={`hidden items-center gap-1.5 text-xs sm:inline-flex ${online ? "text-success" : "text-warning"}`}
      >
        <StatusDot status={online ? "online" : "offline"} />
        {online ? "Connected" : "Offline"}
      </span>
      <Select value={deviceId} onValueChange={setDeviceId} disabled={!devices.data?.length}>
        <SelectTrigger className="w-48 bg-card" aria-label="Select device">
          <SelectValue
            placeholder={
              devices.isError
                ? "Devices unavailable"
                : devices.data
                  ? "No devices yet"
                  : "Loading devices…"
            }
          />
        </SelectTrigger>
        <SelectContent>
          {devices.data?.map((d) => (
            <SelectItem key={d.id} value={d.id}>
              <span className="flex items-center gap-2">
                <StatusDot status={d.status} />
                {d.name}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Link
        to="/notifications"
        className="relative rounded-lg p-2 hover:bg-accent"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
            {unread}
          </span>
        )}
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger className="rounded-full" aria-label="Account">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary/15 text-xs font-semibold uppercase text-primary">
              {(email ?? "ow").slice(0, 2)}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel className="max-w-56 truncate font-normal text-muted-foreground">
            {email}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => void signOut()}>
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
