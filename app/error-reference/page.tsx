import { Suspense } from "react";
import { ErrorReferenceClient } from "@/components/reference/ErrorReferenceClient";

async function ErrorReferenceContent({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  const resolved = await searchParams;
  const rawId = resolved.id;
  const initialId = Array.isArray(rawId) ? rawId[0] : rawId;
  return <ErrorReferenceClient initialSelectedId={initialId} />;
}

export default function ErrorReferencePage(props: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<ErrorReferenceClient />}>
      <ErrorReferenceContent searchParams={props.searchParams} />
    </Suspense>
  );
}
