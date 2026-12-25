"use client";
import { useNavigation } from "@liberia-innovation/native-react";

export function BackButton() {
  const { back } = useNavigation();
  return (
    <button type="button" onClick={() => void back("/explore")}>
      Back
    </button>
  );
}
