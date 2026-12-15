import { Link, useLocation } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "../api";

export default function UserList({ currentUser }) {
  const [listUser, setListUser] = useState([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const location = useLocation();

  const fetchUsersWithCounts = useCallback(
    async ({ silent = false, isCancelled } = {}) => {
      await Promise.resolve();
      if (isCancelled?.()) return;

      if (!silent) {
        setLoading(true);
      }

      try {
        const res = await apiFetch("/api/user");
        const data = await res.json();
        if (isCancelled?.()) return;

        if (!res.ok || !Array.isArray(data.data)) {
          setError(true);
          return;
        }

        let users = data.data;
        const hasServerCounts =
          users.length === 0 ||
          (typeof users[0].photo_count === "number" &&
            typeof users[0].comment_count === "number");

        if (!hasServerCounts) {
          // Fallback: compute counts from /api/photo if Express server wasn't restarted yet
          try {
            const photoRes = await apiFetch("/api/photo");
            const photoData = await photoRes.json();
            if (isCancelled?.()) return;

            if (photoRes.ok && Array.isArray(photoData.data)) {
              const photoCountMap = {};
              const commentCountMap = {};

              for (const p of photoData.data) {
                const pUid = p.user_id || p.user?._id;
                if (pUid) {
                  const key = String(pUid);
                  photoCountMap[key] = (photoCountMap[key] || 0) + 1;
                }
                for (const c of p.comments || []) {
                  const cUid = c.user_id || c.user?._id;
                  if (cUid) {
                    const key = String(cUid);
                    commentCountMap[key] = (commentCountMap[key] || 0) + 1;
                  }
                }
              }

              users = users.map((u) => {
                const idKey = String(u._id);
                return {
                  ...u,
                  photo_count: photoCountMap[idKey] || 0,
                  comment_count: commentCountMap[idKey] || 0,
                };
              });
            }
          } catch {
            // Keep users list even if fallback count fetch fails
          }
        }

        if (!isCancelled?.()) {
          setListUser(users);
          setError(false);
        }
      } catch (err) {
        console.log("Lỗi khi lấy danh sách user:", err);
        if (!isCancelled?.()) setError(true);
      } finally {
        if (!silent && !isCancelled?.()) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!currentUser) {
      return;
    }

    let cancelled = false;
    const load = async () => {
      await fetchUsersWithCounts({ isCancelled: () => cancelled });
    };
    load();

    return () => {
      cancelled = true;
    };
  }, [currentUser, fetchUsersWithCounts]);

  // Refresh count bubbles immediately when a photo is uploaded or comment is added
  useEffect(() => {
    if (!currentUser) return;
    const handleRefreshCounts = () => {
      fetchUsersWithCounts({ silent: true });
    };
    window.addEventListener("photo:uploaded", handleRefreshCounts);
    window.addEventListener("comment:added", handleRefreshCounts);
    return () => {
      window.removeEventListener("photo:uploaded", handleRefreshCounts);
      window.removeEventListener("comment:added", handleRefreshCounts);
    };
  }, [currentUser, fetchUsersWithCounts]);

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
              location.pathname === `/photos/${u._id}` ||
              location.pathname.startsWith(`/photos/${u._id}/`) ||
              location.pathname === `/comments/${u._id}`;

            const photoCount = u.photo_count ?? 0;
            const commentCount = u.comment_count ?? 0;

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

                <div style={styles.bubbleGroup}>
                  <Link
                    to={`/photos/${u._id}`}
                    title={`${photoCount} ảnh đã đăng — Xem ảnh của ${u.first_name}`}
                    style={styles.photoBubble}
                  >
                    {photoCount}
                  </Link>

                  <Link
                    to={`/comments/${u._id}`}
                    title={`${commentCount} bình luận đã viết — Xem tất cả bình luận của ${u.first_name}`}
                    style={styles.commentBubble}
                  >
                    {commentCount}
                  </Link>
                </div>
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
    width: "245px",
    minWidth: "225px",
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
    gap: "8px",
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
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  bubbleGroup: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    flexShrink: 0,
  },
  photoBubble: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: "24px",
    height: "24px",
    padding: "0 6px",
    boxSizing: "border-box",
    borderRadius: "999px",
    background: "#16a34a",
    color: "#ffffff",
    fontSize: "12px",
    fontWeight: 700,
    textDecoration: "none",
    lineHeight: 1,
  },
  commentBubble: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: "24px",
    height: "24px",
    padding: "0 6px",
    boxSizing: "border-box",
    borderRadius: "999px",
    background: "#dc2626",
    color: "#ffffff",
    fontSize: "12px",
    fontWeight: 700,
    textDecoration: "none",
    lineHeight: 1,
  },
};
