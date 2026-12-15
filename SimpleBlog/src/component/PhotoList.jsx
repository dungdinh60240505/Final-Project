import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { API_URL, apiFetch } from "../api";

export default function PhotoList() {
  const { userId } = useParams();
  const [list, setList] = useState([]);
  const [searchId, setSearchId] = useState("");
  const [ownerInfo, setOwnerInfo] = useState(null);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Inline upload state
  const [showAdd, setShowAdd] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");

  // Per-photo comment draft & loading state
  const [commentInputs, setCommentInputs] = useState({});
  const [commentErrors, setCommentErrors] = useState({});
  const [submittingComment, setSubmittingComment] = useState({});

  const fetchPhotos = useCallback(async (targetId) => {
    setLoading(true);
    setError("");
    try {
      const endpoint = targetId ? `/api/photo/${targetId}` : "/api/photo";
      const res = await apiFetch(endpoint);
      const data = await res.json();

      if (!res.ok || data.success === false) {
        setError(data.msg || "Không thể tải danh sách ảnh.");
        setList([]);
      } else {
        setList(Array.isArray(data.data) ? data.data : []);
      }
    } catch (err) {
      console.log("Lỗi lấy photo:", err);
      setError("Lỗi kết nối khi tải danh sách ảnh.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPhotos(userId);
    if (userId) {
      apiFetch(`/api/user/${userId}`)
        .then((r) => r.json())
        .then((d) => {
          if (d && d.success !== false) {
            setOwnerInfo(d.data || d);
          } else {
            setOwnerInfo(null);
          }
        })
        .catch(() => setOwnerInfo(null));
    } else {
      setOwnerInfo(null);
    }
  }, [userId, fetchPhotos]);

  // Listen for uploads from the main toolbar "Add Photo" modal
  useEffect(() => {
    const handlePhotoUploaded = () => {
      fetchPhotos(userId);
    };
    window.addEventListener("photo:uploaded", handlePhotoUploaded);
    return () => {
      window.removeEventListener("photo:uploaded", handlePhotoUploaded);
    };
  }, [userId, fetchPhotos]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchPhotos(searchId.trim() || undefined);
  };

  const handleInlineUpload = async (e) => {
    e.preventDefault();
    setUploadMsg("");
    if (!uploadFile) {
      setUploadMsg("Vui lòng chọn file ảnh trước khi tải lên.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("uploadedphoto", uploadFile);

      const res = await apiFetch("/photos/new", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || data.success === false) {
        setUploadMsg(data.msg || "Tải ảnh thất bại.");
      } else {
        setUploadFile(null);
        setShowAdd(false);
        await fetchPhotos(userId);
      }
    } catch (err) {
      console.error("Lỗi upload:", err);
      setUploadMsg("Không thể tải ảnh lên máy chủ.");
    } finally {
      setUploading(false);
    }
  };

  const handleCommentChange = (photoId, value) => {
    setCommentInputs((prev) => ({ ...prev, [photoId]: value }));
    if (commentErrors[photoId]) {
      setCommentErrors((prev) => ({ ...prev, [photoId]: "" }));
    }
  };

  const handleAddComment = async (e, photoId) => {
    e.preventDefault();
    const text = (commentInputs[photoId] || "").trim();
    if (!text) {
      setCommentErrors((prev) => ({
        ...prev,
        [photoId]: "Vui lòng nhập nội dung bình luận.",
      }));
      return;
    }

    setSubmittingComment((prev) => ({ ...prev, [photoId]: true }));
    setCommentErrors((prev) => ({ ...prev, [photoId]: "" }));

    try {
      const res = await apiFetch(`/commentsOfPhoto/${photoId}`, {
        method: "POST",
        body: JSON.stringify({ comment: text }),
      });
      const data = await res.json();

      if (!res.ok || data.success === false) {
        setCommentErrors((prev) => ({
          ...prev,
          [photoId]: data.msg || "Không thể gửi bình luận.",
        }));
      } else {
        setCommentInputs((prev) => ({ ...prev, [photoId]: "" }));
        if (data.photo) {
          setList((prev) =>
            prev.map((p) => (p._id === photoId ? data.photo : p))
          );
        } else if (data.data) {
          setList((prev) =>
            prev.map((p) =>
              p._id === photoId
                ? { ...p, comments: [...(p.comments || []), data.data] }
                : p
            )
          );
        } else {
          fetchPhotos(userId);
        }
      }
    } catch (err) {
      console.error("Lỗi thêm bình luận:", err);
      setCommentErrors((prev) => ({
        ...prev,
        [photoId]: "Lỗi kết nối máy chủ khi gửi bình luận.",
      }));
    } finally {
      setSubmittingComment((prev) => ({ ...prev, [photoId]: false }));
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <div>
          <h2 style={styles.heading}>
            {ownerInfo
              ? `Ảnh của ${ownerInfo.first_name} ${ownerInfo.last_name}`
              : "Tất cả hình ảnh (Photo List)"}
          </h2>
          {userId && (
            <Link to="/photos" style={styles.backLink}>
              ← Xem tất cả ảnh của mọi người
            </Link>
          )}
        </div>

        <button
          onClick={() => setShowAdd((prev) => !prev)}
          style={styles.uploadToggleBtn}
        >
          {showAdd ? "Đóng khung tải ảnh" : "+ Thêm mới photo"}
        </button>
      </div>

      {/* Tìm kiếm theo ID */}
      <form onSubmit={handleSearch} style={styles.searchBar}>
        <input
          type="text"
          value={searchId}
          onChange={(e) => setSearchId(e.target.value)}
          placeholder="Tìm ảnh theo User ID hoặc Photo ID (để trống để xem tất cả)..."
          style={styles.searchInput}
        />
        <button type="submit" style={styles.searchBtn}>
          Tìm kiếm
        </button>
      </form>

      {/* Khung upload ảnh trực tiếp */}
      {showAdd && (
        <form onSubmit={handleInlineUpload} style={styles.uploadBox}>
          <strong>Tải ảnh mới lên:</strong>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
          />
          <button type="submit" disabled={uploading} style={styles.searchBtn}>
            {uploading ? "Đang tải..." : "Upload"}
          </button>
          {uploadMsg && <span style={{ color: "#dc2626" }}>{uploadMsg}</span>}
        </form>
      )}

      {loading ? (
        <p style={{ textAlign: "center", padding: 24 }}>Đang tải ảnh...</p>
      ) : error ? (
        <p style={{ color: "#dc2626", textAlign: "center", padding: 24 }}>
          {error}
        </p>
      ) : list.length === 0 ? (
        <p style={{ textAlign: "center", padding: 32, color: "#6b7280" }}>
          Chưa có hình ảnh nào. Hãy nhấn &quot;Add Photo&quot; để tải ảnh đầu tiên!
        </p>
      ) : (
        <div style={styles.photoGrid}>
          {list.map((photo) => (
            <div key={photo._id} style={styles.photoCard}>
              <div style={styles.photoMeta}>
                <div>
                  Người đăng:{" "}
                  {photo.user ? (
                    <Link
                      to={`/users/${photo.user._id}`}
                      style={styles.authorLink}
                    >
                      {photo.user.first_name} {photo.user.last_name}
                    </Link>
                  ) : (
                    <span>User #{photo.user_id}</span>
                  )}
                </div>
                <small style={styles.timestamp}>
                  {photo.date_time
                    ? new Date(photo.date_time).toLocaleString("vi-VN")
                    : ""}
                </small>
              </div>

              <div style={styles.imageWrapper}>
                <img
                  src={`${API_URL}/images/${photo.file_name}`}
                  alt={photo.file_name}
                  style={styles.image}
                />
              </div>

              {/* Danh sách bình luận */}
              <div style={styles.commentsSection}>
                <h4 style={styles.commentsTitle}>
                  Bình luận ({photo.comments?.length || 0})
                </h4>

                {photo.comments && photo.comments.length > 0 ? (
                  <div style={styles.commentsList}>
                    {photo.comments.map((cmt, idx) => (
                      <div key={cmt._id || idx} style={styles.commentItem}>
                        <div style={styles.commentHeader}>
                          {cmt.user ? (
                            <Link
                              to={`/users/${cmt.user._id}`}
                              style={styles.commentAuthor}
                            >
                              {cmt.user.first_name} {cmt.user.last_name}
                            </Link>
                          ) : (
                            <span style={styles.commentAuthor}>Người dùng</span>
                          )}
                          <small style={styles.timestamp}>
                            {cmt.date_time
                              ? new Date(cmt.date_time).toLocaleString("vi-VN")
                              : ""}
                          </small>
                        </div>
                        <p style={styles.commentText}>{cmt.comment}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={styles.noComments}>Chưa có bình luận nào.</p>
                )}

                {/* Form tạo bình luận mới */}
                <form
                  onSubmit={(e) => handleAddComment(e, photo._id)}
                  style={styles.commentForm}
                >
                  <input
                    type="text"
                    value={commentInputs[photo._id] || ""}
                    onChange={(e) =>
                      handleCommentChange(photo._id, e.target.value)
                    }
                    placeholder="Viết bình luận cho bức ảnh này..."
                    style={styles.commentInput}
                  />
                  <button
                    type="submit"
                    disabled={submittingComment[photo._id]}
                    style={styles.commentBtn}
                  >
                    {submittingComment[photo._id] ? "Đang gửi..." : "Bình luận"}
                  </button>
                </form>

                {commentErrors[photo._id] && (
                  <div style={styles.commentError}>
                    {commentErrors[photo._id]}
                  </div>
                )}
              </div>
            </div>
          ))}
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
  topBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "16px",
  },
  heading: {
    margin: "0 0 4px 0",
    fontSize: "24px",
    color: "#111827",
  },
  backLink: {
    fontSize: "14px",
    color: "#2563eb",
    textDecoration: "none",
  },
  uploadToggleBtn: {
    padding: "9px 16px",
    background: "#16a34a",
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    fontWeight: 600,
    cursor: "pointer",
  },
  searchBar: {
    display: "flex",
    gap: "10px",
    marginBottom: "18px",
  },
  searchInput: {
    flex: 1,
    padding: "9px 12px",
    fontSize: "14px",
    borderRadius: "6px",
    border: "1px solid #cbd5e1",
  },
  searchBtn: {
    padding: "9px 16px",
    background: "#2563eb",
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    fontWeight: 600,
    cursor: "pointer",
  },
  uploadBox: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    padding: "14px 16px",
    marginBottom: "20px",
    background: "#f0fdf4",
    border: "1px solid #bbf7d0",
    borderRadius: "8px",
  },
  photoGrid: {
    display: "flex",
    flexDirection: "column",
    gap: "24px",
  },
  photoCard: {
    background: "#ffffff",
    border: "1px solid #d1d5db",
    borderRadius: "10px",
    padding: "20px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
  },
  photoMeta: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
    fontSize: "14px",
    color: "#374151",
  },
  authorLink: {
    fontWeight: 600,
    color: "#2563eb",
    textDecoration: "none",
  },
  timestamp: {
    color: "#6b7280",
    fontSize: "12px",
  },
  imageWrapper: {
    textAlign: "center",
    background: "#f8fafc",
    borderRadius: "8px",
    padding: "10px",
    marginBottom: "16px",
  },
  image: {
    maxWidth: "100%",
    maxHeight: "480px",
    borderRadius: "6px",
    objectFit: "contain",
  },
  commentsSection: {
    borderTop: "1px solid #e5e7eb",
    paddingTop: "14px",
  },
  commentsTitle: {
    margin: "0 0 10px 0",
    fontSize: "15px",
    color: "#111827",
  },
  commentsList: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    marginBottom: "14px",
  },
  commentItem: {
    background: "#f9fafb",
    border: "1px solid #e5e7eb",
    borderRadius: "8px",
    padding: "10px 12px",
  },
  commentHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "4px",
  },
  commentAuthor: {
    fontWeight: 600,
    fontSize: "13px",
    color: "#1d4ed8",
    textDecoration: "none",
  },
  commentText: {
    margin: 0,
    fontSize: "14px",
    color: "#1f2937",
    lineHeight: 1.45,
    wordBreak: "break-word",
  },
  noComments: {
    fontSize: "13px",
    color: "#6b7280",
    marginBottom: "12px",
  },
  commentForm: {
    display: "flex",
    gap: "8px",
  },
  commentInput: {
    flex: 1,
    padding: "9px 12px",
    fontSize: "14px",
    borderRadius: "6px",
    border: "1px solid #cbd5e1",
  },
  commentBtn: {
    padding: "9px 16px",
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    fontWeight: 600,
    fontSize: "14px",
    cursor: "pointer",
  },
  commentError: {
    marginTop: "6px",
    fontSize: "13px",
    color: "#dc2626",
  },
};
