import { createBrowserRouter } from "react-router";
import { Dashboard } from "./components/Dashboard";
import { BookmarkDetail } from "./components/BookmarkDetail";
import { Categories } from "./components/Categories";
import { Settings } from "./components/Settings";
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
    path: "/settings",
    Component: Settings,
  },
  {
    path: "*",
    Component: NotFound,
  },
]);
