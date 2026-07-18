import { redirect } from "next/navigation";
import { getAppData } from "@/lib/storage";

export default function RootPage() {
  const data = getAppData();
  if (data.profile) redirect("/dashboard");
  else redirect("/onboarding");
}
