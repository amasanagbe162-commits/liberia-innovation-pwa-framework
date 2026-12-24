"use client";
import { NativeLink } from "@liberia-innovation/native-react";

export default function Explore() {
  return (
    <main>
      <h1>Explore</h1>
      <ul>
        {Array.from({ length: 60 }, (_, index) => index + 1).map((id) => (
          <li key={id} style={{ padding: "0.75rem 0" }}>
            <NativeLink href={`/explore/${id}`}>Item {id}</NativeLink>
          </li>
        ))}
      </ul>
    </main>
  );
}
