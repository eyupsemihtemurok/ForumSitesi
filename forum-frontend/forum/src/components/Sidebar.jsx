import React from "react";
import OnlineUsers from "./OnlineUsers";
import ForumStats from "./ForumStats";

export default function Sidebar() {
  return (
    <aside className="sidebar-wrapper">
      <aside className="sidebar">
        <ForumStats />
      </aside>
      <OnlineUsers />
    </aside>
  );
}
