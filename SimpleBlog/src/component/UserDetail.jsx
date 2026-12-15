import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { apiFetch } from "../api";

export default function UserDetail({ currentUser }) {
  const { userId } = useParams();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    const fetchUser = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await apiFetch(`/api/user/${userId}`);
        const data = await res.json();
        if (!cancelled) {
          if (!res.ok || data.success === false) {
            setError(data.msg || "Không tìm thấy thông tin người dùng.");
          } else {
            setUser(data.data || data);
          }
        }
      } catch (err) {
        console.error("Lỗi lấy thông tin user:", err);
        if (!cancelled) {
          setError("Không thể tải thông tin người dùng.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchUser();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loading) {
    return <p style={{ padding: 24 }}>Đang tải thông tin người dùng...</p>;
  }

  if (error || !user) {
    return (
      <div style={{ padding: 24, color: "#dc2626" }}>
        {error || "Không tìm thấy người dùng."}
      </div>
    );
  }

  const isOwnProfile =
    currentUser && currentUser._id?.toString() === user._id?.toString();

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div>
            <h2 style={styles.name}>
              {user.first_name} {user.last_name}
            </h2>
            {user.login_name && (
              <span style={styles.username}>@{user.login_name}</span>
            )}
          </div>
          {isOwnProfile && <span style={styles.badge}>Tài khoản của bạn</span>}
        </div>

        <div style={styles.infoGrid}>
          <div style={styles.infoItem}>
            <span style={styles.infoLabel}>Địa chỉ (Location):</span>
            <span>{user.location || "Chưa cập nhật"}</span>
          </div>
          <div style={styles.infoItem}>
            <span style={styles.infoLabel}>Nghề nghiệp (Occupation):</span>
            <span>{user.occupation || "Chưa cập nhật"}</span>
          </div>
          <div style={styles.infoItem}>
            <span style={styles.infoLabel}>Mô tả (Description):</span>
            <span>{user.description || "Chưa có mô tả"}</span>
          </div>
        </div>

        <div style={styles.actions}>
          <Link to={`/photos/${user._id}`} style={styles.primaryLink}>
            📷 Xem ảnh của {user.first_name}
          </Link>
          {isOwnProfile && (
            <Link to="/change-password" style={styles.secondaryLink}>
              🔒 Đổi mật khẩu
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: "24px",
  },
  card: {
    maxWidth: "640px",
    background: "#ffffff",
    border: "1px solid #d1d5db",
    borderRadius: "10px",
    padding: "24px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
    textAlign: "left",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottom: "1px solid #e5e7eb",
    paddingBottom: "14px",
    marginBottom: "16px",
  },
  name: {
    margin: "0 0 4px 0",
    fontSize: "24px",
    color: "#111827",
  },
  username: {
    fontSize: "14px",
    color: "#6b7280",
  },
  badge: {
    fontSize: "12px",
    fontWeight: 600,
    padding: "4px 10px",
    borderRadius: "999px",
    background: "#dbeafe",
    color: "#1d4ed8",
  },
  infoGrid: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    marginBottom: "22px",
    fontSize: "15px",
    color: "#374151",
  },
  infoItem: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  infoLabel: {
    fontWeight: 600,
    color: "#111827",
    fontSize: "13px",
  },
  actions: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
  },
  primaryLink: {
    display: "inline-block",
    padding: "9px 16px",
    background: "#2563eb",
    color: "#ffffff",
    textDecoration: "none",
    borderRadius: "6px",
    fontWeight: 600,
    fontSize: "14px",
  },
  secondaryLink: {
    display: "inline-block",
    padding: "9px 16px",
    background: "#f3f4f6",
    color: "#1f2937",
    textDecoration: "none",
    borderRadius: "6px",
    border: "1px solid #d1d5db",
    fontWeight: 600,
    fontSize: "14px",
  },
};

