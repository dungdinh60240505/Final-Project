import { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import Home from "./component/Home";
import About from "./component/About";
import NoMatch from "./component/NoMatch";
import PhotoList from "./component/PhotoList";
import Sidebar from "./component/Sidebar";
import LoginRegister from "./component/LoginRegister";
import ChangePassword from "./component/ChangePassword";
import UserDetail from "./component/UserDetail";
import UserComments from "./component/UserComments";
import AddPhotoModal from "./component/AddPhotoModal";
import {
  apiFetch,
  getStoredUser,
  saveAuth,
  clearAuth,
} from "./api";

function isPhotoDeepLink(pathname, search) {
  if (/^\/photos\/[^/]+\/[^/]+\/?$/.test(pathname)) {
    return true;
  }
  if (pathname === "/photos" && new URLSearchParams(search).has("photo")) {
    return true;
  }
  return false;
}

function formatUserFullName(user) {
  if (!user) return "";
  return (
    [user.first_name, user.last_name].filter(Boolean).join(" ").trim() ||
    user.login_name ||
    ""
  );
}

function AppContent() {
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAddPhotoOpen, setIsAddPhotoOpen] = useState(false);
  const [advancedFeatures, setAdvancedFeatures] = useState(() =>
    isPhotoDeepLink(window.location.pathname, window.location.search)
  );
  const [userNameCache, setUserNameCache] = useState({});
  const navigate = useNavigate();
  const location = useLocation();

  const isAdvancedEnabled =
    advancedFeatures || isPhotoDeepLink(location.pathname, location.search);

  const userDetailMatch = location.pathname.match(/^\/users\/([^/]+)\/?$/);
  const userPhotosMatch = location.pathname.match(
    /^\/photos\/([^/]+)(?:\/[^/]+)?\/?$/
  );
  const userCommentsMatch = location.pathname.match(/^\/comments\/([^/]+)\/?$/);
  const activeContextUserId =
    userDetailMatch?.[1] ||
    userPhotosMatch?.[1] ||
    userCommentsMatch?.[1] ||
    null;

  useEffect(() => {
    if (!currentUser) return;
    let cancelled = false;
    const preloadUsers = async () => {
      try {
        const res = await apiFetch("/api/user");
        const data = await res.json();
        if (!cancelled && res.ok && Array.isArray(data.data)) {
          const map = {};
          for (const u of data.data) {
            if (u?._id) {
              map[String(u._id)] = formatUserFullName(u);
            }
          }
          setUserNameCache((prev) => ({ ...prev, ...map }));
        }
      } catch {
        // Ignore preload errors
      }
    };
    preloadUsers();
    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || !activeContextUserId) return;
    if (
      String(currentUser._id) === String(activeContextUserId) ||
      userNameCache[activeContextUserId]
    ) {
      return;
    }
    let cancelled = false;
    const fetchContextUser = async () => {
      try {
        const res = await apiFetch(`/api/user/${activeContextUserId}`);
        const data = await res.json();
        if (!cancelled && res.ok && data && data.success !== false) {
          const u = data.data || data;
          const fullName = formatUserFullName(u);
          if (fullName) {
            setUserNameCache((prev) => ({
              ...prev,
              [activeContextUserId]: fullName,
            }));
          }
        }
      } catch {
        // Ignore single user fetch errors
      }
    };
    fetchContextUser();
    return () => {
      cancelled = true;
    };
  }, [currentUser, activeContextUserId, userNameCache]);

  const resolvedContextUserName =
    activeContextUserId &&
      currentUser &&
      String(currentUser._id) === String(activeContextUserId)
      ? formatUserFullName(currentUser)
      : activeContextUserId
        ? userNameCache[activeContextUserId] || ""
        : "";

  let topBarContext = "";
  if (userDetailMatch) {
    topBarContext = resolvedContextUserName || "User Details";
  } else if (userPhotosMatch) {
    topBarContext = resolvedContextUserName
      ? `Photos of ${resolvedContextUserName}`
      : "Photos";
  } else if (userCommentsMatch) {
    topBarContext = resolvedContextUserName
      ? `Comments of ${resolvedContextUserName}`
      : "Comments";
  } else if (
    location.pathname === "/photos" ||
    location.pathname === "/photos/"
  ) {
    topBarContext = "All Photos";
  } else if (location.pathname === "/home") {
    topBarContext = "Home";
  } else if (location.pathname === "/about") {
    topBarContext = "About";
  } else if (location.pathname === "/change-password") {
    topBarContext = "Đổi mật khẩu";
  }

  useEffect(() => {
    const handlePopState = () => {
      if (isPhotoDeepLink(window.location.pathname, window.location.search)) {
        setAdvancedFeatures(true);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const handleToggleAdvanced = (e) => {
    const checked = e.target.checked;
    setAdvancedFeatures(checked);
    if (!checked) {
      const match = location.pathname.match(/^\/photos\/([^/]+)\/[^/]+\/?$/);
      if (match) {
        navigate(`/photos/${match[1]}`, { replace: true });
      } else if (
        location.pathname === "/photos" &&
        new URLSearchParams(location.search).has("photo")
      ) {
        navigate("/photos", { replace: true });
      }
    }
  };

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
    const redirectTo = location.state?.from;
    if (
      redirectTo &&
      redirectTo !== "/" &&
      redirectTo !== "/login-register"
    ) {
      navigate(redirectTo, { replace: true });
    } else {
      navigate(`/users/${user._id}`);
    }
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

  const handlePhotoUploaded = (uploadedPhoto) => {
    if (currentUser?._id) {
      if (isAdvancedEnabled && uploadedPhoto?._id) {
        navigate(`/photos/${currentUser._id}/${uploadedPhoto._id}`);
      } else {
        navigate(`/photos/${currentUser._id}`);
      }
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
          {currentUser && (
            <span style={styles.brand}>{formatUserFullName(currentUser)}</span>
          )}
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
          {currentUser && topBarContext && (
            <span style={styles.contextTitle}>{topBarContext}</span>
          )}

          <label style={styles.advancedLabel}>
            <input
              type="checkbox"
              checked={isAdvancedEnabled}
              onChange={handleToggleAdvanced}
              style={styles.advancedCheckbox}
            />
            <span>Enable Advanced Features</span>
          </label>

          {currentUser ? (
            <>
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
                element={
                  <Navigate
                    to="/login-register"
                    state={{ from: `${location.pathname}${location.search}` }}
                    replace
                  />
                }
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
              <Route
                path="/photos"
                element={<PhotoList advancedFeatures={isAdvancedEnabled} />}
              />
              <Route
                path="/photos/:userId"
                element={<PhotoList advancedFeatures={isAdvancedEnabled} />}
              />
              <Route
                path="/photos/:userId/:photoId"
                element={<PhotoList advancedFeatures={isAdvancedEnabled} />}
              />
              <Route path="/comments/:userId" element={<UserComments />} />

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
  contextTitle: {
    fontSize: "15px",
    fontWeight: 700,
    color: "#fef08a",
    background: "rgba(255, 255, 255, 0.12)",
    border: "1px solid rgba(254, 240, 138, 0.35)",
    padding: "6px 12px",
    borderRadius: "6px",
    letterSpacing: "0.2px",
  },
  advancedLabel: {
    display: "inline-flex",
    alignItems: "center",
    gap: "7px",
    padding: "6px 12px",
    borderRadius: "6px",
    background: "rgba(255, 255, 255, 0.14)",
    border: "1px solid rgba(255, 255, 255, 0.25)",
    color: "#ffffff",
    fontSize: "14px",
    fontWeight: 500,
    cursor: "pointer",
    userSelect: "none",
  },
  advancedCheckbox: {
    width: "16px",
    height: "16px",
    cursor: "pointer",
    accentColor: "#22c55e",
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
