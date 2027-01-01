import type { Metadata } from "next";
import { Suspense } from "react";
import ConsentClient from "./consent-client";

export const metadata: Metadata = {
  title: "Autoriser une application",
  robots: { index: false },
};

export default function ConsentPage() {
  return (
    <Suspense>
      <ConsentClient />
    </Suspense>
  );
}
