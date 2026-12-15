import { useState, useEffect, useCallback } from "react";
import {
  useParams,
  useNavigate,
  useLocation,
  useSearchParams,
  Link,
} from "react-router-dom";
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

export default function PhotoList({ advancedFeatures = false }) {
  const { userId, photoId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [list, setList] = useState([]);
  const [loadedKey, setLoadedKey] = useState(null);
  const [searchState, setSearchState] = useState({
    forUserId: userId,
    input: "",
    submittedTarget: null,
  });
  const [ownerInfo, setOwnerInfo] = useState(null);

  const searchId = searchState.forUserId === userId ? searchState.input : "";
  const customTarget =
    searchState.forUserId === userId ? searchState.submittedTarget : null;

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  // Inline upload state
  const [showAdd, setShowAdd] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");

  // Per-photo comment draft & loading state
  const [commentInputs, setCommentInputs] = useState({});
  const [commentErrors, setCommentErrors] = useState({});
  const [submittingComment, setSubmittingComment] = useState({});

  const fetchPhotos = useCallback(async (targetId, isCancelled) => {
    const key = targetId || "__all__";
    await Promise.resolve();
    if (isCancelled?.()) return;
    setLoading(true);
    setError("");
    try {
      const endpoint = targetId ? `/api/photo/${targetId}` : "/api/photo";
      const res = await apiFetch(endpoint);
      const data = await res.json();
      if (isCancelled?.()) return;

      if (!res.ok || data.success === false) {
        setError(data.msg || "Không thể tải danh sách ảnh.");
        setList([]);
      } else {
        setList(Array.isArray(data.data) ? data.data : []);
      }
      setLoadedKey(key);
    } catch (err) {
      if (isCancelled?.()) return;
      console.log("Lỗi lấy photo:", err);
      setError("Lỗi kết nối khi tải danh sách ảnh.");
      setLoadedKey(key);
    } finally {
      if (!isCancelled?.()) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      await fetchPhotos(userId, () => cancelled);
    };
    load();
    if (userId) {
      apiFetch(`/api/user/${userId}`)
        .then((r) => r.json())
        .then((d) => {
          if (!cancelled) {
            if (d && d.success !== false) {
              setOwnerInfo(d.data || d);
            } else {
              setOwnerInfo(null);
            }
          }
        })
        .catch(() => {
          if (!cancelled) setOwnerInfo(null);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [userId, fetchPhotos]);

  // Listen for uploads from the main toolbar "Add Photo" modal
  useEffect(() => {
    const handlePhotoUploaded = () => {
      const activeTarget = customTarget !== null ? customTarget : userId;
      fetchPhotos(activeTarget);
    };
    window.addEventListener("photo:uploaded", handlePhotoUploaded);
    return () => {
      window.removeEventListener("photo:uploaded", handlePhotoUploaded);
    };
  }, [userId, customTarget, fetchPhotos]);

  const expectedKey =
    customTarget !== null ? customTarget || "__all__" : userId || "__all__";
  const isFetching = loading || loadedKey !== expectedKey;
  const isListReady = !isFetching && !error;

  const queryPhotoId = searchParams.get("photo") || "";
  const activePhotoParam =
    userId && customTarget === null ? photoId || queryPhotoId : queryPhotoId;

  const buildPhotoUrl = useCallback(
    (targetPhotoId) => {
      if (userId && customTarget === null) {
        return `/photos/${userId}/${targetPhotoId}`;
      }
      const params = new URLSearchParams(location.search);
      params.set("photo", targetPhotoId);
      return `${location.pathname}?${params.toString()}`;
    },
    [userId, customTarget, location.pathname, location.search]
  );

  // Sync URL to first photo when Advanced Features (Photo Stepper) is enabled
  useEffect(() => {
    if (
      !advancedFeatures ||
      !isListReady ||
      list.length === 0 ||
      activePhotoParam
    ) {
      return;
    }
    const firstPhoto = list[0];
    if (!firstPhoto?._id) return;
    navigate(buildPhotoUrl(firstPhoto._id), { replace: true });
  }, [
    advancedFeatures,
    isListReady,
    list,
    activePhotoParam,
    navigate,
    buildPhotoUrl,
  ]);

  let currentIndex = 0;
  if (advancedFeatures && list.length > 0 && activePhotoParam) {
    const foundById = list.findIndex(
      (p) => String(p._id) === String(activePhotoParam)
    );
    if (foundById !== -1) {
      currentIndex = foundById;
    } else if (/^\d+$/.test(activePhotoParam)) {
      const parsedIdx = Number(activePhotoParam);
      currentIndex =
        parsedIdx >= 0 && parsedIdx < list.length ? parsedIdx : -1;
    } else {
      currentIndex = -1;
    }
  }

  const goToPhotoAtIndex = (targetIdx) => {
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const targetPhoto = list[targetIdx];
    if (!targetPhoto?._id) return;
    setCopiedLink(false);
    navigate(buildPhotoUrl(targetPhoto._id));
  };

  const handleCopyDeepLink = async (targetPhoto) => {
    if (!targetPhoto?._id) return;
    const url = `${window.location.origin}${buildPhotoUrl(targetPhoto._id)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      window.prompt("Sao chép đường dẫn ảnh:", url);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchId.trim();
    setSearchState({
      forUserId: userId,
      input: searchId,
      submittedTarget: trimmed,
    });
    if (advancedFeatures && location.search) {
      navigate(location.pathname, { replace: true });
    }
    fetchPhotos(trimmed || undefined);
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
        const uploadedPhoto = data.data || data;
        setUploadFile(null);
        setShowAdd(false);
        window.dispatchEvent(
          new CustomEvent("photo:uploaded", { detail: uploadedPhoto })
        );
        const activeTarget = customTarget !== null ? customTarget : userId;
        await fetchPhotos(activeTarget);
        if (advancedFeatures && uploadedPhoto?._id) {
          navigate(buildPhotoUrl(uploadedPhoto._id));
        }
      }
    } catch (err) {
      console.error("Lỗi upload:", err);
      setUploadMsg("Không thể tải ảnh lên máy chủ.");
    } finally {
      setUploading(false);
    }
  };

  const handleCommentChange = (targetPhotoId, value) => {
    setCommentInputs((prev) => ({ ...prev, [targetPhotoId]: value }));
    if (commentErrors[targetPhotoId]) {
      setCommentErrors((prev) => ({ ...prev, [targetPhotoId]: "" }));
    }
  };

  const handleAddComment = async (e, targetPhotoId) => {
    e.preventDefault();
    const text = (commentInputs[targetPhotoId] || "").trim();
    if (!text) {
      setCommentErrors((prev) => ({
        ...prev,
        [targetPhotoId]: "Vui lòng nhập nội dung bình luận.",
      }));
      return;
    }

    setSubmittingComment((prev) => ({ ...prev, [targetPhotoId]: true }));
    setCommentErrors((prev) => ({ ...prev, [targetPhotoId]: "" }));

    try {
      const res = await apiFetch(`/commentsOfPhoto/${targetPhotoId}`, {
        method: "POST",
        body: JSON.stringify({ comment: text }),
      });
      const data = await res.json();

      if (!res.ok || data.success === false) {
        setCommentErrors((prev) => ({
          ...prev,
          [targetPhotoId]: data.msg || "Không thể gửi bình luận.",
        }));
      } else {
        setCommentInputs((prev) => ({ ...prev, [targetPhotoId]: "" }));
        window.dispatchEvent(new CustomEvent("comment:added"));
        if (data.photo) {
          setList((prev) =>
            prev.map((p) => (p._id === targetPhotoId ? data.photo : p))
          );
        } else if (data.data) {
          setList((prev) =>
            prev.map((p) =>
              p._id === targetPhotoId
                ? { ...p, comments: [...(p.comments || []), data.data] }
                : p
            )
          );
        } else {
          const activeTarget = customTarget !== null ? customTarget : userId;
          fetchPhotos(activeTarget);
        }
      }
    } catch (err) {
      console.error("Lỗi thêm bình luận:", err);
      setCommentErrors((prev) => ({
        ...prev,
        [targetPhotoId]: "Lỗi kết nối máy chủ khi gửi bình luận.",
      }));
    } finally {
      setSubmittingComment((prev) => ({ ...prev, [targetPhotoId]: false }));
    }
  };

  const renderPhotoCard = (photo) => {
    const photoAuthorId = photo.user?._id || photo.user_id;
    const photoAuthorName = photo.user
      ? [photo.user.first_name, photo.user.last_name]
          .filter(Boolean)
          .join(" ")
          .trim() || photo.user.login_name
      : ownerInfo && String(ownerInfo._id) === String(photo.user_id)
      ? [ownerInfo.first_name, ownerInfo.last_name]
          .filter(Boolean)
          .join(" ")
          .trim()
      : "";

    return (
      <div key={photo._id} style={styles.photoCard}>
        <div style={styles.photoMeta}>
          <div>
            Người đăng:{" "}
            {photoAuthorId ? (
              <Link to={`/users/${photoAuthorId}`} style={styles.authorLink}>
                {photoAuthorName || `User #${photoAuthorId}`}
              </Link>
            ) : (
              <span>{photoAuthorName || "Người dùng"}</span>
            )}
          </div>
          <span style={styles.timestamp}>
            Ngày tạo: {formatFriendlyDateTime(photo.date_time)}
          </span>
        </div>

        <div style={styles.imageWrapper}>
          <img
            src={`${API_URL}/images/${photo.file_name}`}
            alt={photo.file_name}
            style={styles.image}
          />
        </div>

        {/* Toàn bộ bình luận của bức ảnh */}
        <div style={styles.commentsSection}>
          <h4 style={styles.commentsTitle}>
            Bình luận ({photo.comments?.length || 0})
          </h4>

          {photo.comments && photo.comments.length > 0 ? (
            <div style={styles.commentsList}>
              {photo.comments.map((cmt, idx) => {
                const commenterId = cmt.user?._id || cmt.user_id;
                const commenterName = cmt.user
                  ? [cmt.user.first_name, cmt.user.last_name]
                      .filter(Boolean)
                      .join(" ")
                      .trim() ||
                    cmt.user.login_name ||
                    "Người dùng"
                  : "Người dùng";

                return (
                  <div key={cmt._id || idx} style={styles.commentItem}>
                    <div style={styles.commentHeader}>
                      {commenterId ? (
                        <Link
                          to={`/users/${commenterId}`}
                          style={styles.commentAuthor}
                        >
                          {commenterName}
                        </Link>
                      ) : (
                        <span style={styles.commentAuthor}>{commenterName}</span>
                      )}
                      <span style={styles.timestamp}>
                        {formatFriendlyDateTime(cmt.date_time)}
                      </span>
                    </div>
                    <p style={styles.commentText}>{cmt.comment}</p>
                  </div>
                );
              })}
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
              onChange={(e) => handleCommentChange(photo._id, e.target.value)}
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
            <div style={styles.commentError}>{commentErrors[photo._id]}</div>
          )}
        </div>
      </div>
    );
  };

  const isFirstPhoto = currentIndex <= 0;
  const isLastPhoto = currentIndex >= list.length - 1;
  const activePhoto =
    currentIndex >= 0 && currentIndex < list.length ? list[currentIndex] : null;

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <div>
          <h2 style={styles.heading}>
          {userId && ownerInfo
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
          onChange={(e) =>
            setSearchState((prev) => ({
              forUserId: userId,
              input: e.target.value,
              submittedTarget:
                prev.forUserId === userId ? prev.submittedTarget : null,
            }))
          }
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

      {isFetching ? (
        <p style={{ textAlign: "center", padding: 24 }}>Đang tải ảnh...</p>
      ) : error ? (
        <p style={{ color: "#dc2626", textAlign: "center", padding: 24 }}>
          {error}
        </p>
      ) : list.length === 0 ? (
        <p style={{ textAlign: "center", padding: 32, color: "#6b7280" }}>
          Chưa có hình ảnh nào. Hãy nhấn &quot;Add Photo&quot; để tải ảnh đầu tiên!
        </p>
      ) : advancedFeatures ? (
        <div style={styles.stepperContainer}>
          {/* Thanh điều hướng Photo Stepper */}
          <div style={styles.stepperBar}>
            <button
              type="button"
              onClick={() => goToPhotoAtIndex(currentIndex - 1)}
              disabled={isFirstPhoto || !activePhoto}
              style={{
                ...styles.stepperBtn,
                ...(isFirstPhoto || !activePhoto
                  ? styles.stepperBtnDisabled
                  : {}),
              }}
            >
              ← Backward
            </button>

            <div style={styles.stepperInfo}>
              <span style={styles.stepperCount}>
                {activePhoto
                  ? `Ảnh ${currentIndex + 1} / ${list.length}`
                  : `0 / ${list.length}`}
              </span>
              {activePhoto && (
                <button
                  type="button"
                  onClick={() => handleCopyDeepLink(activePhoto)}
                  style={styles.copyLinkBtn}
                  title="Sao chép URL trực tiếp tới bức ảnh này"
                >
                  {copiedLink ? "✓ Đã chép link" : "🔗 Chia sẻ link"}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => goToPhotoAtIndex(currentIndex + 1)}
              disabled={isLastPhoto || !activePhoto}
              style={{
                ...styles.stepperBtn,
                ...(isLastPhoto || !activePhoto
                  ? styles.stepperBtnDisabled
                  : {}),
              }}
            >
              Forward →
            </button>
          </div>

          {activePhoto ? (
            renderPhotoCard(activePhoto)
          ) : (
            <div style={styles.notFoundBox}>
              <p style={{ margin: "0 0 12px 0", color: "#dc2626" }}>
                Không tìm thấy bức ảnh theo đường dẫn này.
              </p>
              <button
                type="button"
                onClick={() => goToPhotoAtIndex(0)}
                style={styles.searchBtn}
              >
                Xem ảnh đầu tiên
              </button>
            </div>
          )}
        </div>
      ) : (
        <div style={styles.photoGrid}>
          {list.map((photo) => renderPhotoCard(photo))}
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
  stepperContainer: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  stepperBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    padding: "12px 16px",
    background: "#ffffff",
    border: "1px solid #d1d5db",
    borderRadius: "10px",
    boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
  },
  stepperBtn: {
    padding: "9px 18px",
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    fontWeight: 600,
    fontSize: "14px",
    cursor: "pointer",
    transition: "opacity 0.15s ease",
  },
  stepperBtnDisabled: {
    background: "#94a3b8",
    opacity: 0.55,
    cursor: "not-allowed",
  },
  stepperInfo: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  stepperCount: {
    fontWeight: 700,
    fontSize: "15px",
    color: "#1e293b",
  },
  copyLinkBtn: {
    padding: "5px 10px",
    background: "#eff6ff",
    color: "#1d4ed8",
    border: "1px solid #bfdbfe",
    borderRadius: "6px",
    fontSize: "12px",
    fontWeight: 600,
    cursor: "pointer",
  },
  notFoundBox: {
    padding: "28px",
    textAlign: "center",
    background: "#ffffff",
    border: "1px solid #fecaca",
    borderRadius: "10px",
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
