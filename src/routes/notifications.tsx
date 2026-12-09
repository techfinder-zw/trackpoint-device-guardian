import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellOff, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { notificationsQuery } from "@/lib/data/queries";
import { dataSource } from "@/lib/data/source";
import { pageHead } from "@/lib/seo";
import { timeAgo } from "@/lib/format";
import { PageHeader, Panel, SeverityBadge } from "@/components/app/bits";
import { EmptyState, QueryView } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notifications")({
  head: () => pageHead("Notifications", "Alerts and updates from your devices."),
  component: Notifications,
});

function Notifications() {
  const qc = useQueryClient();
  const q = useQuery(notificationsQuery);
  const [tab, setTab] = useState("all");
  const markRead = useMutation({
    mutationFn: (ids: string[]) => dataSource.markNotificationsRead(ids),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["notifications"] }),
    onError: (e) => toast.error(e.message),
  });
  const unreadIds = q.data?.filter((n) => !n.read).map((n) => n.id) ?? [];

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Alerts and updates from your devices."
        actions={
          <Button
            variant="outline"
            disabled={!unreadIds.length || markRead.isPending}
            onClick={() => markRead.mutate(unreadIds)}
          >
            <CheckCheck className="mr-2 h-4 w-4" />
            Mark all read
          </Button>
        }
      />
      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="unread">Unread</TabsTrigger>
          <TabsTrigger value="critical">Critical</TabsTrigger>
        </TabsList>
      </Tabs>
      <Panel>
        <QueryView query={q}>
          {(all) => {
            const list = all.filter(
              (n) => tab === "all" || (tab === "unread" ? !n.read : n.severity === "critical"),
            );
            if (!list.length)
              return (
                <EmptyState icon={<BellOff className="h-5 w-5" />} title="You're all caught up" />
              );
            return (
              <ul className="divide-y divide-border">
                {list.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => !n.read && markRead.mutate([n.id])}
                      className={cn(
                        "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 py-3 text-left",
                        n.read && "opacity-60",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-2 h-2 w-2 rounded-full",
                          n.read ? "bg-transparent" : "bg-primary",
                        )}
                      />
                      <div className="min-w-0">
                        <p className="font-medium">{n.title}</p>
                        <p className="text-sm text-muted-foreground">{n.body}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{timeAgo(n.createdAt)}</p>
                      </div>
                      <SeverityBadge severity={n.severity} />
                    </button>
                  </li>
                ))}
              </ul>
            );
          }}
        </QueryView>
      </Panel>
    </>
  );
}
