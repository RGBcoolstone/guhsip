"use client";

import { useMemo } from "react";
import { getSupabaseBrowserClient } from "./client";

export function useSupabase() {
  return useMemo(() => getSupabaseBrowserClient(), []);
}
