// context/ForumContext.jsx
import { createContext, useContext, useEffect, useState } from "react";

export const ForumContext = createContext();

export function ForumProvider({ children }) {
  const [posts, setPosts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [dms, setDms] = useState([]);
  const [loading, setLoading] = useState(true);

  // Burada polling başlar!
  useEffect(() => {
    let isMounted = true;

    const fetchAll = () => {
      setLoading(true);
      // --- Postları çek ---
      fetch('/api/posts')
        .then(r => r.json())
        .then(data => isMounted && setPosts(data))
        .catch(() => isMounted && setPosts([]));
      // --- Bildirimleri çek ---
      fetch('/api/notifications', {
        headers: { Authorization: "Bearer " + localStorage.getItem("token") }
      })
        .then(r => r.json())
        .then(data => isMounted && setNotifications(data))
        .catch(() => isMounted && setNotifications([]));
      // --- DM'leri çek ---
      fetch('/api/messages/inbox', {
        headers: { Authorization: "Bearer " + localStorage.getItem("token") }
      })
        .then(r => r.json())
        .then(data => isMounted && setDms(data))
        .catch(() => isMounted && setDms([]));
      setLoading(false);
    };

    fetchAll();
    const interval = setInterval(fetchAll, 15000); // Her 5 saniyede bir güncelle

    return () => { isMounted = false; clearInterval(interval); };
  }, []);

  // Diğer ek işlevler (ekleyebilirsin)
  return (
    <ForumContext.Provider value={{
      posts,
      notifications,
      dms,
      loading,
      refresh: () => {
        // elle yenilemek için
        fetch('/api/posts')
          .then(r => r.json())
          .then(setPosts);
        fetch('/api/notifications', {
          headers: { Authorization: "Bearer " + localStorage.getItem("token") }
        })
          .then(r => r.json())
          .then(setNotifications);
        fetch('/api/messages/inbox', {
          headers: { Authorization: "Bearer " + localStorage.getItem("token") }
        })
          .then(r => r.json())
          .then(setDms);
      }
    }}>
      {children}
    </ForumContext.Provider>
  );
}
