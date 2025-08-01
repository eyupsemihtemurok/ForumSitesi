import React from "react";
import { FaGithub, FaInstagram, FaTwitter, FaDiscord, FaGlobe } from "react-icons/fa";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export default function Footer() {
  const { t, i18n } = useTranslation();

  return (
    <footer className="footer-modern">
      <div className="footer-row">
        <nav className="footer-menu">
          <Link to="/info?tab=contact">İletişim</Link>
          <Link to="/info?tab=terms">Şartlar</Link>
          <Link to="/info?tab=privacy">Gizlilik</Link>
          <Link to="/info?tab=help">Yardım</Link>
          <Link to="/">Ana sayfa</Link>
        </nav>
        <div className="footer-social-modern">
          <a href="https://github.com/eyupsemihtemurok/" target="_blank" rel="noopener noreferrer" title="GitHub">
            <FaGithub />
          </a>
          <a href="https://www.instagram.com/eyupsemihtemurok" target="_blank" rel="noopener noreferrer" title="Instagram">
            <FaInstagram />
          </a>
          <a href="https://x.com/EyupTemurok" target="_blank" rel="noopener noreferrer" title="X (Twitter)">
            <FaTwitter />
          </a>
          <a href="https://discord.com/users/EypST" target="_blank" rel="noopener noreferrer" title="Discord">
            <FaDiscord />
          </a>
        </div>
      </div>
      <div className="footer-row-2">
        <span className="footer-powered">
          Community Platform By <b>Temurok Forum</b> © 2025
        </span>
      </div>
    </footer>
  );
}
