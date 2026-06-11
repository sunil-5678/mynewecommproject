import { useState } from "react";
import { userLogin, userRegister } from "../api";

const UserAuthPage = ({ onLogin }) => {
  const [mode, setMode]         = useState("login");
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    try {
      const data = mode === "login"
        ? await userLogin(email, password)
        : await userRegister(name, email, password);

      if (data.success) {
        localStorage.setItem("user_token", data.token);
        localStorage.setItem("user_info", JSON.stringify(data.user));
        onLogin(data.token, data.user);
      } else {
        setError(data.detail || "Something went wrong");
      }
    } catch (err) {
      setError("Connection failed");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-xl shadow p-6 w-full max-w-sm">
        <h2 className="text-xl font-bold text-indigo-600 mb-1">
          🛍️ Welcome
        </h2>
        <p className="text-sm text-gray-400 mb-4">
          {mode === "login" ? "Login to continue shopping" : "Create your account"}
        </p>

        {mode === "register" && (
          <input
            type="text" placeholder="Your name"
            value={name} onChange={e => setName(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:border-indigo-400"
          />
        )}

        <input
          type="email" placeholder="Email"
          value={email} onChange={e => setEmail(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:border-indigo-400"
        />
        <input
          type="password" placeholder="Password"
          value={password} onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleSubmit()}
          className="w-full border rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:border-indigo-400"
        />

        {error && (
          <p className="text-xs text-red-500 mb-2">{error}</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition disabled:opacity-50"
        >
          {loading ? "Please wait..." : mode === "login" ? "Login" : "Register"}
        </button>

        <p className="text-center text-xs text-gray-400 mt-3">
          {mode === "login" ? "New here? " : "Already have account? "}
          <button
            onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
            className="text-indigo-500 font-medium"
          >
            {mode === "login" ? "Register" : "Login"}
          </button>
        </p>

        <p className="text-center text-xs text-gray-300 mt-2">
          <button onClick={() => onLogin(null, null)} className="hover:text-gray-400">
            Continue as guest
          </button>
        </p>
      </div>
    </div>
  );
};

export default UserAuthPage;