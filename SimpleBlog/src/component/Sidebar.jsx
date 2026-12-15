import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { apiFetch } from "../api";

export default function Sidebar({ currentUser }) {
  const [listUser, setListUser] = useState([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (!currentUser) {
      setListUser([]);
      setLoading(false);
      setError(false);
      return;
    }

    let cancelled = false;
    const fetchUsers = async () => {
      setLoading(true);
      try {
        const res = await apiFetch("/api/user");
        const data = await res.json();
        if (!cancelled) {
          if (res.ok && Array.isArray(data.data)) {
            setListUser(data.data);
            setError(false);
          } else {
            setError(true);
          }
        }
      } catch (err) {
        console.log("Lỗi khi lấy danh sách user:", err);
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchUsers();
    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  return (
    <aside style={styles.aside}>
      <h3 style={styles.heading}>Danh sách Users</h3>

      {!currentUser ? (
        <p style={styles.muted}>Đăng nhập để xem danh sách người dùng.</p>
      ) : loading ? (
        <p style={styles.muted}>Đang tải...</p>
      ) : error ? (
        <p style={{ color: "#dc2626", fontSize: 14 }}>
          Lỗi khi tải danh sách user
        </p>
      ) : (
        <nav style={styles.nav}>
          {listUser.map((u) => {
            const isActive =
              location.pathname === `/users/${u._id}` ||
              location.pathname === `/photos/${u._id}`;
            return (
              <div
                key={u._id}
                style={{
                  ...styles.userRow,
                  background: isActive ? "#eff6ff" : "#ffffff",
                  borderColor: isActive ? "#3b82f6" : "#e5e7eb",
                }}
              >
                <Link to={`/users/${u._id}`} style={styles.userLink}>
                  {u.first_name} {u.last_name}
                </Link>
                <Link
                  to={`/photos/${u._id}`}
                  title={`Xem ảnh của ${u.first_name}`}
                  style={styles.photoBtn}
                >
                  Ảnh
                </Link>
              </div>
            );
          })}
        </nav>
      )}
    </aside>
  );
}

const styles = {
  aside: {
    width: "230px",
    minWidth: "210px",
    borderRight: "1px solid #e5e7eb",
    background: "#f9fafb",
    padding: "18px 14px",
    boxSizing: "border-box",
    textAlign: "left",
  },
  heading: {
    margin: "0 0 14px 0",
    fontSize: "16px",
    color: "#111827",
    borderBottom: "1px solid #e5e7eb",
    paddingBottom: "8px",
  },
  muted: {
    fontSize: "13px",
    color: "#6b7280",
  },
  nav: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  userRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "6px",
    padding: "8px 10px",
    borderRadius: "6px",
    border: "1px solid #e5e7eb",
  },
  userLink: {
    textDecoration: "none",
    color: "#1f2937",
    fontSize: "14px",
    fontWeight: 500,
    flex: 1,
  },
  photoBtn: {
    textDecoration: "none",
    fontSize: "12px",
    padding: "3px 8px",
    borderRadius: "4px",
    background: "#e0e7ff",
    color: "#1d4ed8",
    fontWeight: 600,
  },
};
