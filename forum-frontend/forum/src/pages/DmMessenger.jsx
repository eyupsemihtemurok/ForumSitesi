import React, { useEffect, useState, useRef, useContext} from "react";
import { useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import Sidebar from "../components/Sidebar";

export default function DmMessenger() {
  const [convos, setConvos] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgInput, setMsgInput] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const msgListRef = useRef(null);
  const { user } = useContext(AuthContext);
  const myId = user?.id;
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const toUser = params.get("to");

  // Sohbet listesini polling ile güncelle (her 10sn)
  useEffect(() => {
    let isMounted = true;
    const fetchConvos = () => {
      setLoadingList(true);
      fetch("/api/messages/conversations", {
        headers: { Authorization: "Bearer " + localStorage.getItem("token") }
      })
        .then(r => r.json())
        .then(data => {
          if (isMounted) {
            // Eğer queryden bir kullanıcı geldiyse ve henüz listede yoksa, fake bir user objesi ekle!
            let newConvos = [...data];
            let toUserObj = null;

            if (toUser) {
              toUserObj = data.find(u => u.username === toUser);
              if (!toUserObj) {
                // Fake obje oluştur:
                toUserObj = {
                  id: null,
                  username: toUser,
                  avatar: "/default-avatar.png",
                  online: 0,
                  last_message: "",
                  last_message_time: "",
                  unread: 0
                };
                newConvos = [toUserObj, ...newConvos];
              }
            }

            setConvos(newConvos);

            // Sadece ilk açılışta kişi seçimi
            if (!selected) {
              setSelected(prev => prev || toUserObj || newConvos[0]);
            }
            setLoadingList(false);
          }
        });
    };
    fetchConvos();
    const interval = setInterval(fetchConvos, 15000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
    // toUser'ı dependency array'e ekle, query değişirse kişi değişsin
  }, [toUser]);

  // Seçili sohbetin mesajlarını polling ile güncelle (her 3sn)
  useEffect(() => {
    if (!selected) return;
    let isMounted = true;
    const fetchMsgs = () => {
      setLoadingMsgs(true);
      fetch(`/api/messages/with/${selected.id}`, {
        headers: { Authorization: "Bearer " + localStorage.getItem("token") }
      })
        .then(r => r.json())
        .then(data => {
          if (isMounted) {
            setMessages(data);
            setLoadingMsgs(false);
            setTimeout(() => {
              msgListRef.current?.scrollTo(0, msgListRef.current.scrollHeight);
            }, 80);
          }
        });
    };
    fetchMsgs();
    const interval = setInterval(fetchMsgs, 15000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [selected]);

  // Mesaj gönder
  const handleSend = (e) => {
    e.preventDefault();
    if (!msgInput.trim() || !selected) return;
    const payload = selected.id
      ? { receiver_id: selected.id, text: msgInput }
      : { receiver_username: selected.username, text: msgInput };

    fetch("/api/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + localStorage.getItem("token")
      },
      body: JSON.stringify(payload)
    })
      .then(r => r.json())
      .then(() => {
        setMsgInput("");
        if (selected.id) {
          fetch(`/api/messages/with/${selected.id}`, {
            headers: { Authorization: "Bearer " + localStorage.getItem("token") }
          })
            .then(r => r.json())
            .then(data => {
              setMessages(data);
              setTimeout(() => {
                msgListRef.current?.scrollTo(0, msgListRef.current.scrollHeight);
              }, 60);
            });
        } else {
          // Yeni konuşma başladığında, konuşmaları güncelle (refresh)
          window.location.reload();
        }
      });
  };

  // Tarihi kısa yaz
  const formatTime = (str) =>
    str ? str.slice(11, 16) : "";

  const formatDate = (str) => {
    if (!str) return ["", ""];
    const [date, time] = str.split("T");
    const formattedDate = date.split("-").reverse().join("/");
    const formattedTime = time.slice(0, 5);
    return [formattedDate, formattedTime];
  };

  return (
    <div className="messenger-page-container">
      {/* Messenger Ana Bölüm (sol) */}
      <div className="messenger-main">
        {/* Sol: Sohbet Listesi */}
        <div className="messenger-sidebar">
          <div className="messenger-title">Sohbetler</div>
          {loadingList ? (
            <div className="messenger-loading">Yükleniyor...</div>
          ) : (
            <div className="messenger-list">
              {convos.length === 0 ? (
                <div className="messenger-empty">Hiç mesaj yok.</div>
              ) : (
                convos.map(user => (
                  <div
                    key={user.id}
                    className={
                      "messenger-user" + (selected?.id === user.id ? " active" : "")
                    }
                    onClick={() => setSelected(user)}
                  >
                    <img
                      src={user.avatar
                        ? (user.avatar.startsWith("/") ? user.avatar : `/${user.avatar}`)
                        : "/default-avatar.png"
                      }
                      alt=""
                      className="messenger-avatar"
                    />
                    <div className="messenger-user-info">
                      <div className="messenger-username">
                        {user.username}
                        {String(user.online) === "1" ? (
                          <span className="messenger-online-dot" />
                        ) : (
                          <span className="messenger-offline-text">Çevrimdışı</span>
                        )}
                      </div>
                      <div className="messenger-lastmsg">
                        {user.last_message}
                      </div>
                    </div>
                    <div className="messenger-msg-meta">
                      <div className="messenger-date">
                        {user.last_message_time && (
                          <>
                            <div className="messenger-date">{formatDate(user.last_message_time)[0]}</div>
                            <div className="messenger-time">{formatDate(user.last_message_time)[1]}</div>
                          </>
                        )}
                        {!!user.unread && (
                          <span className="messenger-badge">{user.unread}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
        {/* Sağ: Sohbet Detay */}
        <div className="messenger-content">
          {!selected ? (
            <div className="messenger-empty-right">Kişi seçiniz.</div>
          ) : (
            <>
              <div className="messenger-header">
                <img
                  src={
                    selected.avatar
                      ? (selected.avatar.startsWith("/") ? selected.avatar : `/${selected.avatar}`)
                      : "/default-avatar.png"
                  }
                  alt=""
                  className="messenger-header-avatar"
                />
                <div>
                  <div className="messenger-header-username">{selected.username}</div>
                  <div className="messenger-header-status">
                    {selected.online ? "Çevrimiçi" : ""}
                  </div>
                </div>
              </div>
              <div className="messenger-messages" ref={msgListRef}>
                {loadingMsgs ? (
                  <div className="messenger-loading">Yükleniyor...</div>
                ) : messages.length === 0 ? (
                  <div className="messenger-empty">Mesaj yok.</div>
                ) : (
                  messages.map((m, i) => (
                    <div
                      key={m.id || i}
                      className={
                        "messenger-message" +
                        ((m.is_mine || m.sender_id === myId) ? " mine" : " theirs")
                      }
                    >
                      <div className="messenger-message-text">{m.text}</div>
                      <span className="messenger-message-time">{formatTime(m.created_at)}</span>
                    </div>
                  ))
                )}
              </div>
              <form className="messenger-form" onSubmit={handleSend} autoComplete="off">
                <input
                  type="text"
                  value={msgInput}
                  onChange={e => setMsgInput(e.target.value)}
                  placeholder="Mesajınızı yazın..."
                />
                <button type="submit" className="btn-hover-scale btn-press">
                  <svg height="21" width="21" viewBox="0 0 24 24"><path fill="white" d="M2 21l21-9-21-9v7l15 2-15 2z" /></svg>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
      {/* Sağda Sidebar */}
      <aside className="right-sidebar">
        <Sidebar />
      </aside>
    </div>
  );
}
