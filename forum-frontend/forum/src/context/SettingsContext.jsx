import { createContext, useState, useEffect } from "react";
import axios from "axios";

export const SettingsContext = createContext();

const parseSettings = (raw) => {
  const parsed = {};
  for (const key in raw) {
    let val = raw[key];
    if (val === "true") parsed[key] = true;
    else if (val === "false") parsed[key] = false;
    else parsed[key] = val;
  }
  return parsed;
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await axios.get("/api/auth/settings/public");
      setSettings(parseSettings(res.data));
    } catch {
      setSettings({});
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, loading, fetchSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}