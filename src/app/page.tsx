import { redirect } from "next/navigation";

// Only redirects, so there is nothing to show instantly.
export const instant = false;

export default function Home() {
  redirect("/inicio");
}
