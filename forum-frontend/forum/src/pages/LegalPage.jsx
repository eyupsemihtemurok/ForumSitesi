import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

// Tab ve içerikler:
const tabs = [
  {
    key: "contact",
    label: "İletişim",
    content: (
      <>
        <h3>Bizimle İletişime Geçin</h3>
        <p>
          Destek veya sorularınız için lütfen <a href="mailto:destek@temurokforum.com">destek@temurokforum.com</a> adresine e-posta gönderin.<br />
          Ayrıca sosyal medya hesaplarımızdan veya forum mesajları üzerinden ulaşabilirsiniz.
        </p>
      </>
    )
  },
  {
    key: "terms",
    label: "Şartlar",
    content: (
      <>
        <h3>Şartlar</h3>
        <ul>
          <li>Forumda etik davranmak zorunludur.</li>
          <li>Hakaret, küfür, yasa dışı paylaşım yasaktır.</li>
          <li>Her üye kendi yazdığı mesajlardan sorumludur.</li>
          <li>Daha fazla detay için moderatörlere ulaşın.</li>
        </ul>
      </>
    )
  },
  {
    key: "privacy",
    label: "Gizlilik",
    content: (
      <>
        <h3>Gizlilik Politikası</h3>
        <p>
          Temurok Forum, kullanıcı verilerini üçüncü şahıslarla paylaşmaz.<br />
          Çerezler ve oturum yönetimi sadece site içi deneyim için kullanılır.<br />
          Gizlilikle ilgili tüm detaylar için bize ulaşabilirsiniz.
        </p>
      </>
    )
  },
  {
    key: "help",
    label: "Yardım",
    content: (
      <>
        <h3>Yardım</h3>
        <p>
          Sıkça sorulan sorular, kullanım rehberi ve destek almak için <a href="/yardim">Yardım Merkezi</a>'ni ziyaret edin.<br />
          Hala sorunuz varsa <a href="mailto:destek@temurokforum.com">bize ulaşın</a>.
        </p>
      </>
    )
  }
];

export default function LegalPage() {
  const location = useLocation();
  const navigate = useNavigate();

  // URL'den tab parametresini al
  const getTabFromUrl = () => {
    const params = new URLSearchParams(location.search);
    const tab = params.get("tab");
    return tabs.some(t => t.key === tab) ? tab : "contact";
  };

  const [activeTab, setActiveTab] = useState(getTabFromUrl());

  // URL değişirse state'i güncelle
  useEffect(() => {
    setActiveTab(getTabFromUrl());
    // eslint-disable-next-line
  }, [location.search]);

  const handleTabClick = (key) => {
    setActiveTab(key);
    navigate(`/info?tab=${key}`);
  };

  const activeContent = tabs.find(tab => tab.key === activeTab)?.content;

  return (
    <div className="legalpage-container">
      <nav className="legalpage-sidebar">
        {tabs.map(tab => (
          <button
            key={tab.key}
            className={`legalpage-tab-btn${activeTab === tab.key ? " active" : ""}`}
            onClick={() => handleTabClick(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </nav>
      <div className="legalpage-content">
        {activeContent}
      </div>
    </div>
  );
}
