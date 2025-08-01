import React, { useEffect, useState } from "react";
import axios from "axios";

export default function OnlineUsers() {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    fetchOnlineUsers();
    const interval = setInterval(fetchOnlineUsers, 30000);
    return () => clearInterval(interval);
  }, []);

  async function fetchOnlineUsers() {
    try {
      const response = await axios.get('/api/profile/online-users');
      setUsers(response.data);
    } catch (error) {
      console.error('Çevrimiçi kullanıcılar alınamadı:', error);
    }
  }

  if (users.length === 0) {
    return (
      <div className="online-users">
        <h3>Çevrimiçi Üyeler</h3>
        <p>Çevrimiçi kullanıcı bulunamadı.</p>
      </div>
    );
  }

  return (
    <div className="online-users">
      <h3>Çevrimiçi Üyeler</h3>
      <ul>
        {users.map(user => (
          <li key={user.id}>
            <img
              src={user.profile_image ? "/" + user.profile_image.replace(/^\/+/, '') : "/default-avatar.png"}
              alt={user.username}
              className="online-user-avatar"
            />
            <span>{user.username}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
