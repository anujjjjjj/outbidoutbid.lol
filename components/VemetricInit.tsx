"use client";

import { useEffect } from "react";
import { initVemetric } from "@/lib/vemetric";

export default function VemetricInit() {
  useEffect(() => {
    initVemetric();
  }, []);
  return null;
}
