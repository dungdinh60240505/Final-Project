import { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  Navigate,
  useNavigate,
} from "react-router-dom";
import Home from "./component/Home";
import About from "./component/About";
import NoMatch from "./component/NoMatch";
import PhotoList from "./component/PhotoList";
import Sidebar from "./component/Sidebar";
import LoginRegister from "./component/LoginRegister";
import ChangePassword from "./component/ChangePassword";
import UserDetail from "./component/UserDetail";
import AddPhotoModal from "./component/AddPhotoModal";
import {
  apiFetch,
  getStoredUser,
  saveAuth,
  clearAuth,
} from "./api";

function AppContent() {
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAddPhotoOpen, setIsAddPhotoOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleUnauthorized = () => {
      setCurrentUser(null);
    };
    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, []);

  useEffect(() => {
    const verifySession = async () => {
      const stored = getStoredUser();
      if (!stored) {
        setCheckingAuth(false);
        return;
      }
      try {
        const res = await apiFetch("/admin/me");
        if (res.ok) {
          const data = await res.json();
          const verifiedUser = data.data || data;
          setCurrentUser(verifiedUser);
          saveAuth(verifiedUser);
        } else {
          clearAuth();
          setCurrentUser(null);
        }
      } catch {
        // Keep stored user if server is momentarily unreachable
      } finally {
        setCheckingAuth(false);
      }
    };
    verifySession();
  }, []);

  const handleLoginSuccess = (user, token) => {
    saveAuth(user, token);
    setCurrentUser(user);
    navigate(`/users/${user._id}`);
  };

  const handleLogout = async () => {
    try {
      await apiFetch("/admin/logout", { method: "POST" });
    } catch (err) {
      console.error("Lỗi khi gọi logout:", err);
    } finally {
      clearAuth();
      setCurrentUser(null);
      navigate("/login-register");
    }
  };

  const handlePhotoUploaded = () => {
    if (currentUser?._id) {
      navigate(`/photos/${currentUser._id}`);
    } else {
      navigate("/photos");
    }
  };

  if (checkingAuth) {
    return (
      <div style={{ padding: 40, textAlign: "center" }}>
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  return (
    <div style={styles.appShell}>
      {/* Main Toolbar */}
      <header style={styles.toolbar}>
        <div style={styles.toolbarLeft}>
          <span style={styles.brand}>PhotoShare</span>
          {currentUser && (
            <nav style={styles.navLinks}>
              <Link to="/home" style={styles.navLink}>
                Home
              </Link>

              <Link to="/photos" style={styles.navLink}>
                Photos
              </Link>

              <Link to={`/users/${currentUser._id}`} style={styles.navLink}>
                Hồ sơ
              </Link>
            </nav>
          )}
        </div>

        <div style={styles.toolbarRight}>
          {currentUser ? (
            <>
              <span style={styles.greeting}>Hi {currentUser.first_name}</span>
              <button
                onClick={() => setIsAddPhotoOpen(true)}
                style={styles.addPhotoBtn}
              >
                Add Photo
              </button>
              <Link to="/change-password" style={styles.changePwdBtn}>
                Đổi mật khẩu
              </Link>
              <button onClick={handleLogout} style={styles.logoutBtn}>
                Logout
              </button>
            </>
          ) : (
            <span style={styles.pleaseLogin}>Please Login</span>
          )}
        </div>
      </header>

      {/* Main Content Area with Left User Sidebar */}
      <div style={styles.bodyLayout}>
        <Sidebar currentUser={currentUser} />

        <main style={styles.mainContent}>
          {!currentUser ? (
            <Routes>
              <Route
                path="/login-register"
                element={<LoginRegister onLoginSuccess={handleLoginSuccess} />}
              />
              <Route
                path="*"
                element={<Navigate to="/login-register" replace />}
              />
            </Routes>
          ) : (
            <Routes>
              <Route
                path="/"
                element={<Navigate to={`/users/${currentUser._id}`} replace />}
              />
              <Route
                path="/login-register"
                element={<Navigate to={`/users/${currentUser._id}`} replace />}
              />
              <Route path="/home" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route
                path="/users/:userId"
                element={<UserDetail currentUser={currentUser} />}
              />
              <Route path="/photos" element={<PhotoList />} />
              <Route path="/photos/:userId" element={<PhotoList />} />

              <Route path="/change-password" element={<ChangePassword />} />
              <Route path="/*" element={<NoMatch />} />
            </Routes>
          )}
        </main>
      </div>

      <AddPhotoModal
        isOpen={isAddPhotoOpen}
        onClose={() => setIsAddPhotoOpen(false)}
        onUploaded={handlePhotoUploaded}
      />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

const styles = {
  appShell: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    background: "#f3f4f6",
    color: "#111827",
  },
  toolbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    padding: "12px 24px",
    background: "#1e3a8a",
    color: "#ffffff",
    boxShadow: "0 2px 6px rgba(0,0,0,0.12)",
  },
  toolbarLeft: {
    display: "flex",
    alignItems: "center",
    gap: "24px",
    flexWrap: "wrap",
  },
  brand: {
    fontSize: "20px",
    fontWeight: 700,
    letterSpacing: "0.3px",
  },
  navLinks: {
    display: "flex",
    gap: "14px",
    flexWrap: "wrap",
  },
  navLink: {
    color: "#e0e7ff",
    textDecoration: "none",
    fontSize: "15px",
    fontWeight: 500,
  },
  toolbarRight: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
  },
  greeting: {
    fontWeight: 600,
    fontSize: "15px",
    marginRight: "4px",
  },
  pleaseLogin: {
    fontWeight: 600,
    fontSize: "15px",
    color: "#fde68a",
  },
  addPhotoBtn: {
    padding: "7px 14px",
    background: "#16a34a",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    fontWeight: 600,
    fontSize: "14px",
    cursor: "pointer",
  },
  changePwdBtn: {
    padding: "7px 14px",
    background: "#3b82f6",
    color: "#ffffff",
    textDecoration: "none",
    borderRadius: "6px",
    fontWeight: 600,
    fontSize: "14px",
  },
  logoutBtn: {
    padding: "7px 14px",
    background: "#dc2626",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    fontWeight: 600,
    fontSize: "14px",
    cursor: "pointer",
  },
  bodyLayout: {
    display: "flex",
    flex: 1,
    minHeight: "calc(100vh - 60px)",
  },
  mainContent: {
    flex: 1,
    overflowY: "auto",
  },
};
