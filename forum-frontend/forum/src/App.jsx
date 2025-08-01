import { Routes, Route } from "react-router-dom";
import React, { useContext, useEffect } from "react";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import AccountDetails from "./pages/AccountDetails";
import DmMessenger from "./pages/DmMessenger";
import Header from './components/Header';
import { AuthContext } from "./context/AuthContext";
import Footer from "./components/Footer";
import { ForumProvider } from './context/ForumContext';
import PostPage from "./pages/PostPage";
import Register from "./pages/Register";
import LegalPage from "./pages/LegalPage";
import CategoryPage from "./pages/CategoryPage";
import SearchPage from './pages/SearchPage';
import MembersPage from "./pages/MembersPage";
import NewPostPage from "./pages/NewPostPage";
import AdminPage from "./pages/AdminPage";
import { SettingsProvider } from "./context/SettingsContext";

export default function App() {
  // Aktiflik durumu
  const { user } = useContext(AuthContext);

  useEffect(() => {
    if (!user) return;

    const sendHeartbeat = () => {
      fetch(`/api/profile/${user.username}/online`, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + localStorage.getItem("token"),
        },
      }).catch(console.error);
    };

    sendHeartbeat(); // hemen gönder
    const interval = setInterval(sendHeartbeat, 10000); // 10 saniyede bir

    return () => clearInterval(interval); // temizle
  }, [user]);

  return (
    <SettingsProvider>
      <ForumProvider>
        <div className="page-fade-in">
          <Header />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/profile/:username" element={<Profile />} />
            <Route path="/profile/:username/edit" element={<AccountDetails />} />
            <Route path="/dm/inbox" element={<DmMessenger />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/posts/:postId" element={<PostPage />} />
            <Route path="/info" element={<LegalPage />} />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/members" element={<MembersPage />} />
            <Route path="/posts/new" element={<NewPostPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Routes>
          <Footer />
        </div>
      </ForumProvider>
    </SettingsProvider>
  );
}
