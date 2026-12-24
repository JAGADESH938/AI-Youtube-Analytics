"use client";

import React, { useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import axios from "axios";

function Provider({ children }: { children: React.ReactNode }) {
  const { user, isSignedIn } = useUser();

  useEffect(() => {
    if (isSignedIn && user) {
      axios.post("/api/user").catch(() => {
        // Ignore user sync errors when database is not yet configured
      });
    }
  }, [isSignedIn, user]);

  return <>{children}</>;
}

export default Provider;
