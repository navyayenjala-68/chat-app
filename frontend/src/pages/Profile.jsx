import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import API from "../services/api";

function Profile() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));

  const [messages, setMessages] = useState([]);
  const [about, setAbout] = useState(
    localStorage.getItem("about") || "Hey there! I am using Chat."
  );

  useEffect(() => {
    API.get("/messages")
      .then((res) => {
        setMessages(res.data);
      })
      .catch((error) => {
        console.log(error);
      });
  }, []);

  const profileStats = useMemo(() => {
    const myMessages = messages.filter((msg) => {
      const sender = msg.sender || msg.username;
      return sender === user.username;
    });

    const contacts = new Set();

    messages.forEach((msg) => {
      const sender = msg.sender || msg.username;

      if (sender === user.username && msg.receiver) {
        contacts.add(msg.receiver);
      }

      if (msg.receiver === user.username && sender) {
        contacts.add(sender);
      }
    });

    return {
      contacts: contacts.size,
      messages: myMessages.length,
    };
  }, [messages, user.username]);

  const saveAbout = () => {
    localStorage.setItem("about", about);
    alert("Profile updated");
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen bg-[#f7f1ff] px-4 py-6 text-[#252131]">
      <div className="mx-auto max-w-3xl overflow-hidden rounded bg-white shadow-xl">
        <header className="flex items-center gap-3 bg-[#c7b8ff] px-4 py-4 text-white">
          <button
            type="button"
            onClick={() => navigate("/chat")}
            className="grid h-10 w-10 place-items-center rounded bg-white/20 text-xl"
            title="Back to chat"
          >
            &lt;
          </button>
          <div>
            <h1 className="text-xl font-bold">Profile</h1>
            <p className="text-sm text-white/80">Account and chat details</p>
          </div>
        </header>

        <section className="bg-[#fff8f1] px-6 py-8 text-center">
          <div className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-[#e8ddff] text-5xl font-bold text-[#7c5cff] shadow-inner">
            {user.username?.charAt(0).toUpperCase()}
          </div>
          <h2 className="mt-4 text-2xl font-bold">{user.username}</h2>
          <p className="mt-1 text-sm text-slate-500">{user.email}</p>
        </section>

        <section className="grid gap-4 p-5 md:grid-cols-2">
          <div className="rounded bg-[#f7f1ff] p-4">
            <p className="text-sm font-semibold text-slate-500">Chats</p>
            <p className="mt-2 text-3xl font-bold text-[#7c5cff]">
              {profileStats.contacts}
            </p>
          </div>
          <div className="rounded bg-[#fff1f5] p-4">
            <p className="text-sm font-semibold text-slate-500">Messages sent</p>
            <p className="mt-2 text-3xl font-bold text-[#d35d8b]">
              {profileStats.messages}
            </p>
          </div>
        </section>

        <section className="border-t border-slate-100 p-5">
          <label className="text-sm font-semibold text-slate-500" htmlFor="about">
            About
          </label>
          <textarea
            id="about"
            rows="3"
            value={about}
            onChange={(e) => setAbout(e.target.value)}
            className="mt-2 w-full resize-none rounded border border-slate-200 bg-white px-4 py-3 outline-none focus:border-[#c7b8ff]"
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={saveAbout}
              className="rounded bg-[#a78bfa] px-5 py-3 font-semibold text-white hover:bg-[#8b6ff0]"
            >
              Save Profile
            </button>
            <button
              type="button"
              onClick={() => navigate("/chat")}
              className="rounded bg-[#f1eaff] px-5 py-3 font-semibold text-[#6f54d9]"
            >
              Back to Chat
            </button>
            <button
              type="button"
              onClick={logout}
              className="rounded bg-[#ffe4ec] px-5 py-3 font-semibold text-[#b43b68]"
            >
              Logout
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Profile;
