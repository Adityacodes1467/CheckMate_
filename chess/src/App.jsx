import { Routes, Route } from "react-router-dom";
import RootLayout from "./layouts/RootLayout";
import Home from "./pages/Home";
import Play from "./pages/Play";
import HowToPlay from "./pages/HowToPlay";
import About from "./pages/About";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";
import PlayersLayout from "./pages/players/PlayersLayout";
import Leaderboard from "./pages/players/Leaderboard";
import PlayerProfile from "./pages/players/PlayerProfile";

function App() {
  return (
    <Routes>
      <Route element={<RootLayout />}>
        <Route index element={<Home />} />
        <Route path="play" element={<Play />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="how-to-play" element={<HowToPlay />} />
        <Route path="about" element={<About />} />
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
