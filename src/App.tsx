/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import Dashboard from "./components/Dashboard";
import InstallPage from "./components/InstallPage";
import AppShell from "./components/AppShell";

export default function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };

    // Support popstate event when navigating browser history
    window.addEventListener("popstate", handleLocationChange);
    return () => {
      window.removeEventListener("popstate", handleLocationChange);
    };
  }, []);

  // Simple client-side routing parser
  const pathParts = currentPath.split("/").filter(Boolean);

  if (pathParts[0] === "install" && pathParts[1]) {
    return <InstallPage appId={pathParts[1]} />;
  }

  if (pathParts[0] === "app" && pathParts[1]) {
    return <AppShell appId={pathParts[1]} />;
  }

  return <Dashboard />;
}

