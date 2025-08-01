import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";

// ---- TÜM CSS'LER ----
import "./components/Header.css";
import "./components/Footer.css";
import "./pages/home.css";
import "./pages/login.css";
import "./pages/Profile.css";
import "./pages/DmMessenger.css";
import "./styles/darkmode.css";
import "./App.css";
import "./index.css";
import "./pages/PostPage.css";
import "./pages/AccountDetails.css";
import "./pages/LegalPage.css"
import './animations.css';
import './pages/CategoryPage.css';
import "./components/ReportModal.css";
import "./pages/SearchPage.css";
import "./pages/MembersPage.css";
import "./pages/NewPostPage.css";
import "./components/UserPreviewModal.css";
import "./pages/AdminPage.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);
