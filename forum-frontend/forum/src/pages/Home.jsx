import ForumTopPanel from "../components/ForumTopPanel";
import ForumCategories from "../components/ForumCategories";
import Sidebar from "../components/Sidebar";
import { useNavigate } from "react-router-dom";

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="homepage-container">
      <div className="main-content">
        <div className="left-column">
          <ForumTopPanel />
          <ForumCategories />
        </div>
        <aside className="right-column">
          <Sidebar />
        </aside>
      </div>
    </div>
  );
}
