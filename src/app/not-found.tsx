import type { Metadata } from "next";
import Link from "next/link";
import { MessagePage } from "@/components/message-page";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFoundPage() {
  return (
    <MessagePage
      title="Page not found"
      action={
        <Link href="/" className="button-primary">
          Back to the shop
        </Link>
      }
    >
      <p>This page does not exist, or the link is wrong.</p>
    </MessagePage>
  );
}
