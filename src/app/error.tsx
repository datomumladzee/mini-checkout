"use client";

import { MessagePage } from "@/components/message-page";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <MessagePage
      title="Something went wrong"
      action={
        <button type="button" onClick={retry} className="button-primary">
          Try again
        </button>
      }
    >
      <p>We could not load this page. Please try again in a moment.</p>
    </MessagePage>
  );
}
