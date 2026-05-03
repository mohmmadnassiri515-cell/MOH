import { Ionicons } from "@expo/vector-icons";

/** Map category icon name (from backend) to an Ionicons name. */
export function categoryIonIcon(key?: string): keyof typeof Ionicons.glyphMap {
  switch ((key || "").toLowerCase()) {
    case "zap":
      return "flash";
    case "droplet":
      return "water";
    case "wind":
      return "snow";
    case "hammer":
      return "hammer";
    case "paintbrush":
      return "color-palette";
    case "hard-hat":
      return "construct";
    case "layers":
      return "layers";
    case "anvil":
      return "build";
    default:
      return "briefcase";
  }
}

export function formatIQD(n?: number | null): string {
  if (!n && n !== 0) return "0 د.ع";
  try {
    return `${Math.round(n).toLocaleString("en-US")} د.ع`;
  } catch {
    return `${n} د.ع`;
  }
}

export function timeAgo(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  const diff = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diff < 60) return "الآن";
  if (diff < 3600) return `قبل ${Math.floor(diff / 60)} د`;
  if (diff < 86400) return `قبل ${Math.floor(diff / 3600)} س`;
  const days = Math.floor(diff / 86400);
  if (days < 30) return `قبل ${days} يوم`;
  return d.toLocaleDateString("ar-IQ");
}

export function formatDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("ar-IQ", { year: "numeric", month: "short", day: "numeric" });
}

export function orderStatusAr(status: string): { label: string; color: string } {
  switch (status) {
    case "pending":
      return { label: "قيد الانتظار", color: "#F59E0B" };
    case "accepted":
      return { label: "مقبول", color: "#3B82F6" };
    case "rejected":
      return { label: "مرفوض", color: "#E11D48" };
    case "completed":
      return { label: "مكتمل", color: "#10B981" };
    case "cancelled":
      return { label: "ملغى", color: "#64748B" };
    default:
      return { label: status, color: "#64748B" };
  }
}
