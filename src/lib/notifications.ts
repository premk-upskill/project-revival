import { supabase } from "@/integrations/supabase/client";
import { activeDemoPersona, isDemoMode, markDemoNotificationRead, readDemo } from "@/lib/mock-data";

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  created_at: string;
}

export async function fetchMyNotifications(): Promise<NotificationItem[]> {
  if (isDemoMode())
    return readDemo().notifications.filter((n) => n.user_id === activeDemoPersona());
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) {
    console.error("Error fetching notifications:", error);
    return [];
  }
  return data as unknown as NotificationItem[];
}

export async function markNotificationAsRead(id: string) {
  if (isDemoMode()) {
    markDemoNotificationRead(id);
    return;
  }
  await supabase.from("notifications").update({ read: true }).eq("id", id);
}
