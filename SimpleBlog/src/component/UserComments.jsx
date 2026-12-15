import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { API_URL, apiFetch } from "../api";

function formatFriendlyDateTime(dateInput) {
  if (!dateInput) return "Không rõ thời gian";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "Không rõ thời gian";

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${hours}:${minutes} - ${day}/${month}/${year}`;
}

export default function UserComments() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const [comments, setComments] = useState([]);
  const [loadedForUser, setLoadedForUser] = useState(null);
  const [userInfo, setUserInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchUserComments = useCallback(async (targetUserId, isCancelled) => {
    if (!targetUserId) return;
    await Promise.resolve();
    if (isCancelled?.()) return;

    setLoading(true);
    setError("");

    try {
      const res = await apiFetch(`/api/comment/user/${targetUserId}`);
      if (res.ok) {
        const data = await res.json();
        if (isCancelled?.()) return;
        if (data && data.success !== false && Array.isArray(data.data)) {
          setComments(data.data);
          setLoadedForUser(targetUserId);
          return;
        }
      }

      // Fallback: derive from /api/photo if backend hasn't been restarted yet
      const photoRes = await apiFetch("/api/photo");
      const photoData = await photoRes.json();
      if (isCancelled?.()) return;

      if (!photoRes.ok || photoData.success === false) {
        setError(
          photoData.msg || "Không thể tải danh sách bình luận của người dùng."
        );
        setComments([]);
      } else {
        const allPhotos = Array.isArray(photoData.data) ? photoData.data : [];
        const extracted = [];
        for (const photo of allPhotos) {
          for (const cmt of photo.comments || []) {
            const cmtAuthorId = cmt.user_id || cmt.user?._id;
            if (cmtAuthorId && String(cmtAuthorId) === String(targetUserId)) {
              extracted.push({
                _id: cmt._id,
                comment: cmt.comment,
                date_time: cmt.date_time,
                user_id: cmtAuthorId,
                user: cmt.user || null,
                photo_id: photo._id,
                file_name: photo.file_name,
                photo_user_id: photo.user_id || photo.user?._id,
                photo_owner: photo.user || null,
                photo_date_time: photo.date_time,
              });
            }
          }
        }
        extracted.sort(
          (a, b) => new Date(b.date_time || 0) - new Date(a.date_time || 0)
        );
        setComments(extracted);
      }
      setLoadedForUser(targetUserId);
    } catch (err) {
      if (isCancelled?.()) return;
      console.error("Lỗi khi tải bình luận của user:", err);
      setError("Lỗi kết nối máy chủ khi tải danh sách bình luận.");
      setLoadedForUser(targetUserId);
    } finally {
      if (!isCancelled?.()) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    const load = async () => {
      await fetchUserComments(userId, () => cancelled);
    };
    load();

    apiFetch(`/api/user/${userId}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) {
          if (d && d.success !== false) {
            setUserInfo(d.data || d);
          } else {
            setUserInfo(null);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setUserInfo(null);
      });

    return () => {
      cancelled = true;
    };
  }, [userId, fetchUserComments]);

  const handleNavigateToPhoto = (item) => {
    const ownerId = item.photo_user_id || item.photo_owner?._id;
    if (ownerId && item.photo_id) {
      navigate(`/photos/${ownerId}/${item.photo_id}`);
    } else if (item.photo_id) {
      navigate(`/photos?photo=${item.photo_id}`);
    }
  };

  const isFetching = loading || loadedForUser !== userId;
  const fullName =
    userInfo && String(userInfo._id) === String(userId)
      ? [userInfo.first_name, userInfo.last_name].filter(Boolean).join(" ")
      : "";

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.heading}>
            {fullName
              ? `Tất cả bình luận của ${fullName}`
              : "Danh sách bình luận của người dùng"}
          </h2>
          <div style={styles.subLinks}>
            {userId && (
              <Link to={`/users/${userId}`} style={styles.subLink}>
                ← Xem hồ sơ {fullName || "người dùng"}
              </Link>
            )}
            {userId && (
              <Link to={`/photos/${userId}`} style={styles.subLink}>
                📷 Xem ảnh của {fullName || "người dùng"}
              </Link>
            )}
          </div>
        </div>
        {!isFetching && !error && (
          <span style={styles.totalBadge}>{comments.length} bình luận</span>
        )}
      </div>

      {isFetching ? (
        <p style={styles.statusText}>Đang tải danh sách bình luận...</p>
      ) : error ? (
        <p style={{ ...styles.statusText, color: "#dc2626" }}>{error}</p>
      ) : comments.length === 0 ? (
        <div style={styles.emptyBox}>
          Người dùng này chưa viết bình luận nào.
        </div>
      ) : (
        <div style={styles.commentList}>
          {comments.map((item, idx) => {
            const ownerName = item.photo_owner
              ? [item.photo_owner.first_name, item.photo_owner.last_name]
                  .filter(Boolean)
                  .join(" ")
              : "";

            return (
              <div
                key={item._id || `${item.photo_id}-${idx}`}
                onClick={() => handleNavigateToPhoto(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleNavigateToPhoto(item);
                  }
                }}
                style={styles.commentCard}
                title="Nhấp để xem trang chi tiết bức ảnh này"
              >
                <div style={styles.thumbWrapper}>
                  <img
                    src={`${API_URL}/images/${item.file_name}`}
                    alt={item.file_name}
                    style={styles.thumbnail}
                  />
                </div>

                <div style={styles.commentBody}>
                  <div style={styles.metaRow}>
                    <span style={styles.photoOwnerInfo}>
                      {ownerName
                        ? `Bình luận trên ảnh của ${ownerName}`
                        : "Bình luận trên ảnh"}
                    </span>
                    <span style={styles.timestamp}>
                      {formatFriendlyDateTime(item.date_time)}
                    </span>
                  </div>

                  <p style={styles.commentText}>{item.comment}</p>

                  <span style={styles.viewPhotoHint}>
                    Xem chi tiết bức ảnh →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const styles = {
  page: {
    padding: "20px 24px",
    textAlign: "left",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "20px",
  },
  heading: {
    margin: "0 0 6px 0",
    fontSize: "24px",
    color: "#111827",
  },
  subLinks: {
    display: "flex",
    gap: "16px",
    flexWrap: "wrap",
  },
  subLink: {
    fontSize: "14px",
    color: "#2563eb",
    textDecoration: "none",
    fontWeight: 500,
  },
  totalBadge: {
    padding: "6px 12px",
    borderRadius: "999px",
    background: "#fee2e2",
    color: "#b91c1c",
    fontWeight: 700,
    fontSize: "13px",
  },
  statusText: {
    textAlign: "center",
    padding: "28px",
    color: "#4b5563",
  },
  emptyBox: {
    padding: "32px",
    textAlign: "center",
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: "10px",
    color: "#6b7280",
  },
  commentList: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  commentCard: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
    padding: "14px 16px",
    background: "#ffffff",
    border: "1px solid #d1d5db",
    borderRadius: "10px",
    boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
    cursor: "pointer",
    transition: "border-color 0.15s ease, box-shadow 0.15s ease",
  },
  thumbWrapper: {
    width: "84px",
    height: "84px",
    minWidth: "84px",
    borderRadius: "8px",
    overflow: "hidden",
    background: "#f1f5f9",
    border: "1px solid #e2e8f0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  thumbnail: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  commentBody: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  metaRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "8px",
  },
  photoOwnerInfo: {
    fontSize: "13px",
    fontWeight: 600,
    color: "#475569",
  },
  timestamp: {
    fontSize: "12px",
    color: "#6b7280",
  },
  commentText: {
    margin: 0,
    fontSize: "15px",
    color: "#111827",
    lineHeight: 1.45,
    wordBreak: "break-word",
  },
  viewPhotoHint: {
    fontSize: "13px",
    fontWeight: 600,
    color: "#2563eb",
  },
};

