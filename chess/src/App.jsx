import { lazy } from "react";
import { Routes, Route } from "react-router-dom";
import RootLayout from "./layouts/RootLayout";
import Home from "./pages/Home";

// Code splitting: each page below becomes its own JavaScript file that the
// browser downloads only when that page is first visited. Play is the
// biggest win, since it brings in chess.js and the whole game UI.
// Home stays a normal import because it is the first page most people see.
const Play = lazy(() => import("./pages/Play"));
const HowToPlay = lazy(() => import("./pages/HowToPlay"));
const About = lazy(() => import("./pages/About"));
const NotFound = lazy(() => import("./pages/NotFound"));
const PlayersLayout = lazy(() => import("./pages/players/PlayersLayout"));
const Leaderboard = lazy(() => import("./pages/players/Leaderboard"));
const PlayerProfile = lazy(() => import("./pages/players/PlayerProfile"));
const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() => import("./pages/Dashboard"));

// Route tree. Nested <Route>s render inside their parent's <Outlet />:
//
//   RootLayout (Navbar + Footer)
//   ├── /                    Home
//   ├── /play                Play
//   ├── /how-to-play         HowToPlay
//   ├── /about               About
//   ├── /login               Login
//   ├── /dashboard           Dashboard (profile form + project overview)
//   ├── /players             PlayersLayout (header + search form)
//   │   ├── (index)          Leaderboard
//   │   └── :username        PlayerProfile  (dynamic segment)
//   └── *                    NotFound
function App() {
  return (
    <Routes>
      <Route element={<RootLayout />}>
        <Route index element={<Home />} />
        <Route path="play" element={<Play />} />
        <Route path="how-to-play" element={<HowToPlay />} />
        <Route path="about" element={<About />} />
        <Route path="login" element={<Login />} />
        <Route path="dashboard" element={<Dashboard />} />

        <Route path="players" element={<PlayersLayout />}>
          <Route index element={<Leaderboard />} />
          <Route path=":username" element={<PlayerProfile />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;
