import { BackButton } from "./back-button";

export default async function Item({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main>
      <BackButton />
      <h1>Item {id}</h1>
    </main>
  );
}
