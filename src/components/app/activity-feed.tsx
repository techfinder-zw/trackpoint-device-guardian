import { BatteryMedium, MapPin, RefreshCw, ShieldAlert, Hexagon } from "lucide-react";
import type { ActivityItem } from "@/lib/data/types";
import { timeAgo } from "@/lib/format";

const icons = { location: MapPin, battery: BatteryMedium, security: ShieldAlert, sync: RefreshCw, geofence: Hexagon };

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-border">
      {items.map((a) => { const Icon = icons[a.kind]; return (
        <li key={a.id} className="relative flex gap-3">
          <span className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground"><Icon className="h-4 w-4" /></span>
          <div className="min-w-0 pt-1">
            <p className="text-sm">{a.message}</p>
            <p className="text-xs text-muted-foreground">{timeAgo(a.at)}</p>
          </div>
        </li>
      ); })}
    </ol>
  );
}
