import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import io from "socket.io-client";

import API from "../services/api";
import { supabase } from "../config/supabase";

const socket = io(
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5000",
  {
  autoConnect: false,
  }
);

const emojiGroups = [
  {
    title: "Smileys",
    emojis: [
      "😀",
      "😃",
      "😄",
      "😁",
      "😆",
      "😂",
      "🤣",
      "😊",
      "😇",
      "🙂",
      "😉",
      "😍",
      "🥰",
      "😘",
      "😋",
      "😎",
      "🤩",
      "🥳",
      "😏",
      "😌",
      "😔",
      "😢",
      "😭",
      "😤",
      "😡",
      "🤯",
      "😴",
      "🤔",
      "🙄",
      "😬",
      "🤐",
      "🤗",
    ],
  },
  {
    title: "Hands",
    emojis: [
      "👍",
      "👎",
      "👌",
      "✌️",
      "🤞",
      "🤟",
      "🤘",
      "👊",
      "✊",
      "👏",
      "🙌",
      "🫶",
      "🙏",
      "🤝",
      "💪",
      "👋",
      "🤙",
      "☝️",
      "👆",
      "👇",
      "👉",
      "👈",
    ],
  },
  {
    title: "Love",
    emojis: [
      "❤️",
      "🧡",
      "💛",
      "💚",
      "💙",
      "💜",
      "🖤",
      "🤍",
      "🤎",
      "💔",
      "❣️",
      "💕",
      "💞",
      "💓",
      "💗",
      "💖",
      "💘",
      "💝",
      "💋",
    ],
  },
  {
    title: "Fun",
    emojis: [
      "🔥",
      "✨",
      "⭐",
      "🌟",
      "💫",
      "💯",
      "✅",
      "❌",
      "🎉",
      "🎊",
      "🎂",
      "🎁",
      "🏆",
      "🥇",
      "⚡",
      "☀️",
      "🌙",
      "☕",
      "🍕",
      "🍔",
      "🍟",
      "🍫",
    ],
  },
];

function Chat() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));
  const messageEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const selectedUserRef = useRef("");

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [typingUser, setTypingUser] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedUser, setSelectedUser] = useState("");

  useEffect(() => {
    let active = true;

    Promise.all([API.get("/messages"), API.get("/auth/users")])
      .then(([messageRes, userRes]) => {
        if (!active) return;

        const users = userRes.data
          .map((contact) => contact.username)
          .filter((username) => username !== user.username);

        setMessages(messageRes.data);
        setContacts(users);

        if (users.length > 0) {
          setSelectedUser((currentUser) => currentUser || users[0]);
        }
      })
      .catch((error) => {
        console.log(error);
      });

    return () => {
      active = false;
    };
  }, [user.username]);

  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);

  useEffect(() => {
    if (!user?.username) return;

    if (!socket.connected) {
      socket.auth = {
        token: localStorage.getItem("token"),
      };

      socket.connect();
    }

    socket.emit("join", user.username);

    socket.on("online_users", setOnlineUsers);

    socket.on("receive_message", (data) => {
      const sender = data.sender || data.username;
      const incomingMessage = {
        ...data,
        status: "Delivered",
      };

      setMessages((prev) => [...prev, incomingMessage]);

      if (sender && sender !== selectedUserRef.current) {
        setUnreadCounts((counts) => ({
          ...counts,
          [sender]: (counts[sender] || 0) + 1,
        }));
      }
    });

    socket.on("typing", (username) => {
      if (username !== user.username) {
        setTypingUser(username);

        window.setTimeout(() => {
          setTypingUser("");
        }, 1200);
      }
    });

    return () => {
      socket.off("online_users");
      socket.off("receive_message");
      socket.off("typing");
    };
  }, [user?.username]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, selectedUser]);

  const conversationMessages = useMemo(() => {
    return messages.filter((msg) => {
      const sender = msg.sender || msg.username;

      return (
        (sender === user.username && msg.receiver === selectedUser) ||
        (sender === selectedUser && msg.receiver === user.username) ||
        (!msg.receiver && (sender === user.username || sender === selectedUser))
      );
    });
  }, [messages, selectedUser, user.username]);

  const getLastMessage = (username) => {
    const lastMessage = messages
      .filter((msg) => {
        const sender = msg.sender || msg.username;

        return (
          (sender === user.username && msg.receiver === username) ||
          (sender === username && msg.receiver === user.username) ||
          (!msg.receiver && (sender === user.username || sender === username))
        );
      })
      .at(-1);

    if (!lastMessage) return "Tap to start chatting";
    if (lastMessage.text) return lastMessage.text;
    if (lastMessage.image) return "Photo";

    return "Message";
  };

  const sendMessage = async () => {
    if (!selectedUser) {
      alert("Select a contact");
      return;
    }

    if (!message.trim() && !selectedImage) return;

    let imageUrl = "";

    try {
      if (selectedImage) {
        const fileName = `${Date.now()}-${selectedImage.name}`;
        const { error } = await supabase.storage
          .from("chat-images")
          .upload(fileName, selectedImage);

        if (error) {
          console.log(error);
        } else {
          const { data: publicUrlData } = supabase.storage
            .from("chat-images")
            .getPublicUrl(fileName);

          imageUrl = publicUrlData.publicUrl;
        }
      }

      const messageData = {
        sender: user.username,
        receiver: selectedUser,
        text: message.trim(),
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        status: "Sent",
        image: imageUrl,
      };

      await API.post("/messages", messageData);
      socket.emit("send_message", messageData);

      setMessages((prev) => [...prev, messageData]);
      setMessage("");
      setSelectedImage(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleTyping = (value) => {
    setMessage(value);
    socket.emit("typing", user.username);
  };

  const handleSelectUser = (username) => {
    setSelectedUser(username);
    setShowEmojiPicker(false);
    setUnreadCounts((counts) => ({
      ...counts,
      [username]: 0,
    }));
  };

  const insertEmoji = (emoji) => {
    setMessage((currentMessage) => `${currentMessage}${emoji}`);
    setShowEmojiPicker(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
  };

  const selectedIsOnline = onlineUsers.includes(selectedUser);
  const visibleContacts = contacts.length
    ? contacts
    : onlineUsers.filter((username) => username !== user.username);

  return (
    <div
      className={`h-screen overflow-hidden ${
        darkMode ? "bg-[#171322] text-slate-100" : "bg-[#f7f1ff] text-[#252131]"
      }`}
    >
      <div className="mx-auto flex h-full max-w-7xl border-x border-black/10">
        <aside
          className={`${
            selectedUser ? "hidden md:flex" : "flex"
          } w-full flex-col md:w-[380px] ${
            darkMode ? "bg-[#171322]" : "bg-white"
          }`}
        >
          <header
            className={`flex min-h-16 items-center justify-between px-4 ${
              darkMode ? "bg-[#251d35]" : "bg-[#f1eaff]"
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => navigate("/profile")}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#c7b8ff] font-bold text-white"
                title="Open profile"
              >
                {user.username?.charAt(0).toUpperCase()}
              </button>
              <div className="min-w-0">
                <p className="truncate font-semibold">{user.username}</p>
                <p className="text-xs text-[#7c5cff]">Available</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                title="Toggle theme"
                onClick={() => setDarkMode((value) => !value)}
                className={`h-9 rounded px-3 text-sm font-medium ${
                  darkMode ? "bg-[#332846]" : "bg-white"
                }`}
              >
                {darkMode ? "Light" : "Dark"}
              </button>
              <button
                type="button"
                onClick={logout}
                className="h-9 rounded bg-[#a78bfa] px-3 text-sm font-semibold text-white"
              >
                Logout
              </button>
            </div>
          </header>

          <div
            className={`border-b px-3 py-2 ${
              darkMode ? "border-[#332846]" : "border-[#f1eaff]"
            }`}
          >
            <div
              className={`rounded px-4 py-2 text-sm ${
                darkMode ? "bg-[#251d35] text-slate-300" : "bg-[#fff8f1] text-slate-500"
              }`}
            >
              Search or start a new chat
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {visibleContacts.map((username) => {
              const isOnline = onlineUsers.includes(username);
              const unreadCount = unreadCounts[username] || 0;

              return (
                <button
                  type="button"
                  key={username}
                  onClick={() => handleSelectUser(username)}
                  className={`flex w-full items-center gap-3 border-b px-4 py-3 text-left ${
                    selectedUser === username
                      ? darkMode
                        ? "bg-[#332846]"
                        : "bg-[#f1eaff]"
                      : darkMode
                        ? "border-[#251d35] hover:bg-[#251d35]"
                        : "border-[#f1eaff] hover:bg-[#fff8f1]"
                  }`}
                >
                  <div className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#e8ddff] font-bold text-[#7c5cff]">
                    {username.charAt(0).toUpperCase()}
                    {isOnline && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-[#d35d8b]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate font-semibold">{username}</p>
                      {unreadCount > 0 ? (
                        <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-[#d35d8b] px-1.5 text-xs font-bold text-white">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      ) : (
                        <span className="shrink-0 text-xs opacity-60">
                          {isOnline ? "online" : ""}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-sm opacity-60">
                      {getLastMessage(username)}
                    </p>
                  </div>
                </button>
              );
            })}

            {visibleContacts.length === 0 && (
              <div className="px-6 py-10 text-center text-sm opacity-60">
                No contacts yet. Register another account in a second browser tab to chat.
              </div>
            )}
          </div>
        </aside>

        <main
          className={`${
            selectedUser ? "flex" : "hidden md:flex"
          } min-w-0 flex-1 flex-col ${
            darkMode ? "bg-[#120f1a]" : "bg-[#fff8f1]"
          }`}
        >
          <header
            className={`flex min-h-16 items-center justify-between px-4 ${
              darkMode ? "bg-[#251d35]" : "bg-[#f1eaff]"
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedUser("")}
                className="h-9 rounded px-3 text-xl md:hidden"
              >
                &lt;
              </button>
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#e8ddff] font-bold text-[#7c5cff]">
                {selectedUser ? selectedUser.charAt(0).toUpperCase() : "?"}
              </div>
              <div className="min-w-0">
                <h1 className="truncate font-semibold">
                  {selectedUser || "Select a chat"}
                </h1>
                <p className="truncate text-xs opacity-70">
                  {typingUser === selectedUser
                    ? "typing..."
                    : selectedIsOnline
                      ? "online"
                      : selectedUser
                        ? "offline"
                        : "Choose a contact to begin"}
                </p>
              </div>
            </div>
          </header>

          <section className="min-h-0 flex-1 overflow-y-auto px-3 py-5 md:px-10">
            <div className="mx-auto flex max-w-4xl flex-col gap-2">
              {conversationMessages.map((msg, index) => {
                const sender = msg.sender || msg.username;
                const fromMe = sender === user.username;

                return (
                  <div
                    key={`${sender}-${msg.time}-${index}`}
                    className={`flex ${fromMe ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[82%] rounded px-3 py-2 shadow-sm md:max-w-[64%] ${
                        fromMe
                          ? "bg-[#e8ddff] text-[#252131]"
                          : darkMode
                            ? "bg-[#251d35] text-slate-100"
                            : "bg-white text-[#252131]"
                      }`}
                    >
                      {msg.image && (
                        <img
                          src={msg.image}
                          alt="chat upload"
                          className="mb-2 max-h-72 w-full rounded object-cover"
                        />
                      )}
                      {msg.text && <p className="whitespace-pre-wrap break-words text-[15px]">{msg.text}</p>}
                      <div className="mt-1 flex justify-end gap-1 text-[11px] opacity-60">
                        <span>{msg.time}</span>
                        {fromMe && <span>{msg.status === "Delivered" ? "Seen" : msg.status}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messageEndRef} />
            </div>
          </section>

          {selectedImage && (
            <div
              className={`border-t px-4 py-2 text-sm ${
                darkMode ? "border-[#332846] bg-[#251d35]" : "border-[#eadfff] bg-white"
              }`}
            >
              <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
                <span className="truncate">Photo selected: {selectedImage.name}</span>
                <button
                  type="button"
                  onClick={() => setSelectedImage(null)}
                  className="rounded bg-black/10 px-3 py-1"
                >
                  Remove
                </button>
              </div>
            </div>
          )}

          <footer
            className={`px-3 py-3 ${
              darkMode ? "bg-[#251d35]" : "bg-[#f1eaff]"
            }`}
          >
            <div className="mx-auto flex max-w-4xl items-end gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setSelectedImage(e.target.files[0])}
              />
              <button
                type="button"
                title="Attach photo"
                onClick={() => fileInputRef.current?.click()}
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl ${
                  darkMode ? "bg-[#332846]" : "bg-white"
                }`}
              >
                +
              </button>
              <div className="relative">
                <button
                  type="button"
                  title="Emoji"
                  onClick={() => setShowEmojiPicker((value) => !value)}
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl ${
                    darkMode ? "bg-[#332846]" : "bg-white"
                  }`}
                >
                  ☺
                </button>

                {showEmojiPicker && (
                  <div
                    className={`absolute bottom-14 left-0 z-10 max-h-80 w-80 overflow-y-auto rounded p-3 shadow-xl ${
                      darkMode ? "bg-[#251d35]" : "bg-white"
                    }`}
                  >
                    {emojiGroups.map((group) => (
                      <div key={group.title} className="mb-3 last:mb-0">
                        <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide opacity-60">
                          {group.title}
                        </p>
                        <div className="grid grid-cols-8 gap-1">
                          {group.emojis.map((emoji) => (
                            <button
                              type="button"
                              key={`${group.title}-${emoji}`}
                              onClick={() => insertEmoji(emoji)}
                              className={`grid h-8 w-8 place-items-center rounded text-lg ${
                                darkMode ? "hover:bg-[#332846]" : "hover:bg-[#f1eaff]"
                              }`}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <textarea
                rows="1"
                placeholder={selectedUser ? "Type a message" : "Select a contact first"}
                disabled={!selectedUser}
                className={`max-h-32 min-h-11 flex-1 resize-none rounded px-4 py-3 outline-none ${
                  darkMode ? "bg-[#332846] text-white" : "bg-white text-[#252131]"
                }`}
                value={message}
                onChange={(e) => handleTyping(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <button
                type="button"
                onClick={sendMessage}
                disabled={!selectedUser || (!message.trim() && !selectedImage)}
                className="h-11 shrink-0 rounded-full bg-[#a78bfa] px-5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Send
              </button>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default Chat;
