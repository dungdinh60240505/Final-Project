import { useState } from "react";
import { apiFetch } from "../api";

const initialRegisterState = {
  login_name: "",
  password: "",
  confirmPassword: "",
  first_name: "",
  last_name: "",
  location: "",
  occupation: "",
  description: "",
};

export default function LoginRegister({ onLoginSuccess }) {
  // Login state
  const [loginName, setLoginName] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Register state
  const [regForm, setRegForm] = useState(initialRegisterState);
  const [regError, setRegError] = useState("");
  const [regSuccess, setRegSuccess] = useState("");
  const [regLoading, setRegLoading] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError("");

    if (!loginName.trim() || !loginPassword) {
      setLoginError("Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.");
      return;
    }

    setLoginLoading(true);
    try {
      const res = await apiFetch("/admin/login", {
        method: "POST",
        body: JSON.stringify({
          login_name: loginName.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok || data.success === false) {
        setLoginError(data.msg || "Đăng nhập thất bại, vui lòng thử lại.");
      } else {
        const userObj = data.data || {
          _id: data._id,
          login_name: data.login_name,
          first_name: data.first_name,
          last_name: data.last_name,
          location: data.location,
          description: data.description,
          occupation: data.occupation,
        };
        onLoginSuccess(userObj, data.token);
      }
    } catch (err) {
      console.error("Lỗi đăng nhập:", err);
      setLoginError("Không thể kết nối tới máy chủ. Vui lòng kiểm tra server.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegChange = (e) => {
    const { name, value } = e.target;
    setRegForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegError("");
    setRegSuccess("");

    if (!regForm.login_name.trim()) {
      setRegError("Vui lòng nhập tên đăng nhập (login_name).");
      return;
    }
    if (!regForm.password) {
      setRegError("Vui lòng nhập mật khẩu.");
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      setRegError("Hai mật khẩu không trùng khớp. Vui lòng kiểm tra lại.");
      return;
    }
    if (!regForm.first_name.trim() || !regForm.last_name.trim()) {
      setRegError("Vui lòng nhập đầy đủ Họ và Tên.");
      return;
    }

    setRegLoading(true);
    try {
      const res = await apiFetch("/user", {
        method: "POST",
        body: JSON.stringify({
          login_name: regForm.login_name.trim(),
          password: regForm.password,
          first_name: regForm.first_name.trim(),
          last_name: regForm.last_name.trim(),
          location: regForm.location.trim(),
          occupation: regForm.occupation.trim(),
          description: regForm.description.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || data.success === false) {
        setRegError(data.msg || "Đăng ký thất bại.");
      } else {
        setRegSuccess(
          `Đăng ký tài khoản "${data.login_name}" thành công! Bạn có thể đăng nhập ngay bây giờ.`
        );
        setRegForm(initialRegisterState);
      }
    } catch (err) {
      console.error("Lỗi đăng ký:", err);
      setRegError("Không thể kết nối tới máy chủ để đăng ký.");
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div style={styles.wrapper}>
      {/* Đăng nhập */}
      <div style={styles.card}>
        <h2 style={styles.cardTitle}>Đăng nhập</h2>
        <p style={styles.hint}>
          Đăng nhập để xem ảnh, bình luận và tải ảnh lên.
        </p>

        {loginError && <div style={styles.errorBox}>{loginError}</div>}

        <form onSubmit={handleLoginSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Tên đăng nhập (Login Name) *</label>
            <input
              type="text"
              value={loginName}
              onChange={(e) => setLoginName(e.target.value)}
              placeholder="Ví dụ: malcolm, ripley, ousterhout..."
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Mật khẩu *</label>
            <input
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Nhập mật khẩu..."
              style={styles.input}
            />
          </div>

          <button type="submit" disabled={loginLoading} style={styles.primaryBtn}>
            {loginLoading ? "Đang đăng nhập..." : "Đăng nhập (Login)"}
          </button>
        </form>
      </div>

      {/* Đăng ký */}
      <div style={styles.card}>
        <h2 style={styles.cardTitle}>Đăng ký tài khoản mới</h2>
        <p style={styles.hint}>
          Điền thông tin bên dưới để tạo tài khoản mới (các mục * là bắt buộc).
        </p>

        {regError && <div style={styles.errorBox}>{regError}</div>}
        {regSuccess && <div style={styles.successBox}>{regSuccess}</div>}

        <form onSubmit={handleRegisterSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Tên đăng nhập (Login Name) *</label>
            <input
              type="text"
              name="login_name"
              value={regForm.login_name}
              onChange={handleRegChange}
              placeholder="Nhập tên đăng nhập..."
              style={styles.input}
            />
          </div>

          <div style={styles.row}>
            <div style={{ ...styles.field, flex: 1 }}>
              <label style={styles.label}>Mật khẩu *</label>
              <input
                type="password"
                name="password"
                value={regForm.password}
                onChange={handleRegChange}
                placeholder="Nhập mật khẩu..."
                style={styles.input}
              />
            </div>

            <div style={{ ...styles.field, flex: 1 }}>
              <label style={styles.label}>Nhập lại mật khẩu *</label>
              <input
                type="password"
                name="confirmPassword"
                value={regForm.confirmPassword}
                onChange={handleRegChange}
                placeholder="Xác nhận mật khẩu..."
                style={styles.input}
              />
            </div>
          </div>

          <div style={styles.row}>
            <div style={{ ...styles.field, flex: 1 }}>
              <label style={styles.label}>Tên (First Name) *</label>
              <input
                type="text"
                name="first_name"
                value={regForm.first_name}
                onChange={handleRegChange}
                placeholder="Ví dụ: An"
                style={styles.input}
              />
            </div>

            <div style={{ ...styles.field, flex: 1 }}>
              <label style={styles.label}>Họ (Last Name) *</label>
              <input
                type="text"
                name="last_name"
                value={regForm.last_name}
                onChange={handleRegChange}
                placeholder="Ví dụ: Nguyễn"
                style={styles.input}
              />
            </div>
          </div>

          <div style={styles.row}>
            <div style={{ ...styles.field, flex: 1 }}>
              <label style={styles.label}>Địa chỉ (Location)</label>
              <input
                type="text"
                name="location"
                value={regForm.location}
                onChange={handleRegChange}
                placeholder="Ví dụ: Hà Nội"
                style={styles.input}
              />
            </div>

            <div style={{ ...styles.field, flex: 1 }}>
              <label style={styles.label}>Nghề nghiệp (Occupation)</label>
              <input
                type="text"
                name="occupation"
                value={regForm.occupation}
                onChange={handleRegChange}
                placeholder="Ví dụ: Sinh viên PTIT"
                style={styles.input}
              />
            </div>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Mô tả (Description)</label>
            <textarea
              name="description"
              value={regForm.description}
              onChange={handleRegChange}
              placeholder="Giới thiệu ngắn về bạn..."
              rows={2}
              style={{ ...styles.input, resize: "vertical" }}
            />
          </div>

          <button type="submit" disabled={regLoading} style={styles.secondaryBtn}>
            {regLoading ? "Đang xử lý..." : "Register Me"}
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    display: "flex",
    flexWrap: "wrap",
    gap: "24px",
    justifyContent: "center",
    alignItems: "flex-start",
    padding: "32px 20px",
    maxWidth: "1100px",
    margin: "0 auto",
  },
  card: {
    flex: "1 1 380px",
    maxWidth: "520px",
    background: "#ffffff",
    border: "1px solid #d1d5db",
    borderRadius: "10px",
    padding: "24px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
    textAlign: "left",
  },
  cardTitle: {
    margin: "0 0 6px 0",
    fontSize: "22px",
    color: "#111827",
  },
  hint: {
    margin: "0 0 16px 0",
    fontSize: "14px",
    color: "#6b7280",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  row: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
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
    outline: "none",
    fontFamily: "inherit",
  },
  primaryBtn: {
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
  secondaryBtn: {
    marginTop: "6px",
    padding: "10px 16px",
    fontSize: "15px",
    fontWeight: 600,
    color: "#fff",
    background: "#16a34a",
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

