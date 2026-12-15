import { useState } from "react";
import { apiFetch } from "../api";

export default function AddPhotoModal({ isOpen, onClose, onUploaded }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setError("");
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setSelectedFile(null);
      setPreviewUrl("");
    }
  };

  const resetAndClose = () => {
    setSelectedFile(null);
    setPreviewUrl("");
    setError("");
    onClose();
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Vui lòng chọn một file ảnh trước khi tải lên.");
      return;
    }

    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("uploadedphoto", selectedFile);

      const res = await apiFetch("/photos/new", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok || data.success === false) {
        setError(data.msg || "Tải ảnh lên thất bại.");
      } else {
        const uploadedPhoto = data.data || data;
        window.dispatchEvent(
          new CustomEvent("photo:uploaded", { detail: uploadedPhoto })
        );
        if (onUploaded) {
          onUploaded(uploadedPhoto);
        }
        resetAndClose();
      }
    } catch (err) {
      console.error("Lỗi upload ảnh:", err);
      setError("Không thể kết nối tới máy chủ để tải ảnh.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={styles.backdrop} onClick={resetAndClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h3 style={{ margin: 0 }}>Tải ảnh mới lên (Add Photo)</h3>
          <button onClick={resetAndClose} style={styles.closeBtn}>
            ✕
          </button>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}

        <form onSubmit={handleUpload} style={styles.form}>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            style={styles.fileInput}
          />

          {previewUrl && (
            <div style={styles.previewWrapper}>
              <img src={previewUrl} alt="Preview" style={styles.previewImg} />
            </div>
          )}

          <div style={styles.actions}>
            <button
              type="button"
              onClick={resetAndClose}
              style={styles.cancelBtn}
            >
              Huỷ
            </button>
            <button type="submit" disabled={uploading} style={styles.uploadBtn}>
              {uploading ? "Đang tải lên..." : "Tải ảnh lên"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  backdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.45)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modal: {
    width: "90%",
    maxWidth: "460px",
    background: "#fff",
    borderRadius: "10px",
    padding: "20px",
    boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
  },
  closeBtn: {
    background: "transparent",
    border: "none",
    fontSize: "18px",
    cursor: "pointer",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  fileInput: {
    padding: "8px",
    border: "1px dashed #94a3b8",
    borderRadius: "6px",
  },
  previewWrapper: {
    textAlign: "center",
    background: "#f8fafc",
    padding: "8px",
    borderRadius: "8px",
    border: "1px solid #e2e8f0",
  },
  previewImg: {
    maxWidth: "100%",
    maxHeight: "240px",
    borderRadius: "6px",
    objectFit: "contain",
  },
  actions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
  },
  cancelBtn: {
    padding: "8px 14px",
    borderRadius: "6px",
    border: "1px solid #cbd5e1",
    background: "#fff",
    cursor: "pointer",
  },
  uploadBtn: {
    padding: "8px 16px",
    borderRadius: "6px",
    border: "none",
    background: "#2563eb",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  errorBox: {
    padding: "9px 12px",
    marginBottom: "12px",
    borderRadius: "6px",
    background: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#dc2626",
    fontSize: "14px",
  },
};

