import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { isMobileLayout } from "../shell/segments";
import { LAST_ROUTE_KEY } from "../urls";

// Redirects the user to the last route they visited,
// and handles any context changes that should happen before entering the new route
export const Redirect = () => {
  const [route, setRoute] = useState<string>();

  useEffect(() => {
    // Phones navigate by project, so a first visit starts at the project list.
    const lastRoute =
      localStorage.getItem(LAST_ROUTE_KEY) ??
      (isMobileLayout() ? "/projects" : "/chip");
    setRoute(lastRoute);
  }, []);

  return route ? <Navigate to={route} /> : <></>;
};
