import { useState } from "react";
import { apiFetch } from "../api";

export default function ChangePassword() {
  const [form, setForm] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.old_password) {
      setError("Vui lòng nhập mật khẩu hiện tại.");
      return;
    }
    if (!form.new_password.trim()) {
      setError("Vui lòng nhập mật khẩu mới.");
      return;
    }
    if (form.new_password !== form.confirm_password) {
      setError("Xác nhận mật khẩu mới không khớp.");
      return;
    }
    if (form.old_password === form.new_password) {
      setError("Mật khẩu mới phải khác mật khẩu hiện tại.");
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch("/admin/change-password", {
        method: "POST",
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok || data.success === false) {
        setError(data.msg || "Đổi mật khẩu thất bại.");
      } else {
        setSuccess(data.msg || "Đổi mật khẩu thành công!");
        setForm({
          old_password: "",
          new_password: "",
          confirm_password: "",
        });
      }
    } catch (err) {
      console.error("Lỗi đổi mật khẩu:", err);
      setError("Không thể kết nối tới máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h2 style={styles.title}>Đổi mật khẩu</h2>
        <p style={styles.subtitle}>
          Cập nhật mật khẩu mới cho tài khoản của bạn.
        </p>

        {error && <div style={styles.errorBox}>{error}</div>}
        {success && <div style={styles.successBox}>{success}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Mật khẩu hiện tại *</label>
            <input
              type="password"
              name="old_password"
              value={form.old_password}
              onChange={handleChange}
              placeholder="Nhập mật khẩu hiện tại..."
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Mật khẩu mới *</label>
            <input
              type="password"
              name="new_password"
              value={form.new_password}
              onChange={handleChange}
              placeholder="Nhập mật khẩu mới..."
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Nhập lại mật khẩu mới *</label>
            <input
              type="password"
              name="confirm_password"
              value={form.confirm_password}
              onChange={handleChange}
              placeholder="Xác nhận mật khẩu mới..."
              style={styles.input}
            />
          </div>

          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? "Đang lưu..." : "Lưu mật khẩu mới"}
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: "32px 20px",
    display: "flex",
    justifyContent: "center",
  },
  card: {
    width: "100%",
    maxWidth: "460px",
    background: "#ffffff",
    border: "1px solid #d1d5db",
    borderRadius: "10px",
    padding: "24px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
    textAlign: "left",
  },
  title: {
    margin: "0 0 6px 0",
    fontSize: "22px",
    color: "#111827",
  },
  subtitle: {
    margin: "0 0 18px 0",
    fontSize: "14px",
    color: "#6b7280",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "5px",
  },
  label: {
    fontSize: "14px",
    fontWeight: 600,
    color: "#374151",
  },
  input: {
    padding: "9px 12px",
    fontSize: "14px",
    borderRadius: "6px",
    border: "1px solid #cbd5e1",
  },
  button: {
    marginTop: "6px",
    padding: "10px 16px",
    fontSize: "15px",
    fontWeight: 600,
    color: "#fff",
    background: "#2563eb",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  errorBox: {
    padding: "10px 12px",
    marginBottom: "12px",
    borderRadius: "6px",
    background: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#dc2626",
    fontSize: "14px",
  },
  successBox: {
    padding: "10px 12px",
    marginBottom: "12px",
    borderRadius: "6px",
    background: "#f0fdf4",
    border: "1px solid #bbf7d0",
    color: "#15803d",
    fontSize: "14px",
  },
};

