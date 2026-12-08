import type { Metadata } from "next";
import { Pending } from "../pending";

export const metadata: Metadata = { title: "Termos de Uso" };

export default function Page() {
  return <Pending title="Termos de Uso" />;
}
