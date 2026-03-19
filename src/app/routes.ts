import { createBrowserRouter } from "react-router";
import { Dashboard } from "./components/Dashboard";
import { BookmarkDetail } from "./components/BookmarkDetail";
import { Categories } from "./components/Categories";

import { NotFound } from "./components/NotFound";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Dashboard,
  },
  {
    path: "/bookmark/:id",
    Component: BookmarkDetail,
  },
  {
    path: "/categories",
    Component: Categories,
  },

  {
    path: "*",
    Component: NotFound,
  },
]);
