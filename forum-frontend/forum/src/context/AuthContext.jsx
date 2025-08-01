// src/context/AuthContext.jsx
import React, { createContext, useState, useEffect } from "react";
import jwtDecode from "../utils/jwtDecode";

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  useEffect(() => {
    let savedUser = null;
    try {
      const userStr = localStorage.getItem("user");
      // userStr null, undefined, "undefined" gibi bozuksa null ata
      if (userStr && userStr !== "undefined") {
        savedUser = JSON.parse(userStr);
      }
    } catch {
      savedUser = null;
    }
    const token = localStorage.getItem("token");

    if (savedUser) {
      setUser(savedUser);
    } else if (token) {
      try {
        const decoded = jwtDecode(token);
        const userData = {
          id: decoded.id,
          username: decoded.username,
          role: decoded.role,
        };
        setUser(userData);
        localStorage.setItem("user", JSON.stringify(userData));
      } catch {
        // Token geçersizse temizle
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }
    }
  }, []);

  const login = (accessToken, userData) => {
    try {
      let userObj = userData;
      if (!userObj) {
        const decoded = jwtDecode(accessToken);
        userObj = {
          id: decoded.id,
          username: decoded.username,
          role: decoded.role,
        };
      }
      // === accessToken'ı ekle! ===
      const userWithToken = { ...userObj, accessToken };

      setUser(userWithToken);
      localStorage.setItem("user", JSON.stringify(userWithToken));
      localStorage.setItem("token", accessToken);
    } catch {
      setUser(null);
      localStorage.removeItem("user");
      localStorage.removeItem("token");
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
  };

  const setProfileImage = (profile_image) => {
    setUser(prev => {
      const newUser = { ...prev, profile_image };
      localStorage.setItem("user", JSON.stringify(newUser));
      return newUser;
    });
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, setProfileImage }}>
      {children}
    </AuthContext.Provider>
  );
}
