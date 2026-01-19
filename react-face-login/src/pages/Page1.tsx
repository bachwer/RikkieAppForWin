// ================= react-face-login/src/fale/Page1.tsx =================
import { useCallback } from "react";

export default function Page1() {
    const go = useCallback(() => {
        // mở popup FaceLogin (Electron)
        window.authAPI.openFaceLogin();

        // polling server đợi payload
        const timer = setInterval(async () => {
            try {
                const res = await window.authAPI.checkPayload();
                if (res && res.received) {
                    clearInterval(timer);
                    window.location.href = "/page2";
                }
            } catch (err) {
                // ignore – server chưa sẵn sàng
            }
        }, 300);
    }, []);

    return (
        <div
            style={{
                height: "100vh",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                background: "white"
            }}
        >
            <div
                style={{
                    width: 620,
                    padding: "50px 40px 65px",
                    background: "white",
                    borderRadius: 18,
                    textAlign: "center",
                    boxShadow: "0 20px 60px rgba(0,0,0,.25)"
                }}
            >
                <div
                    style={{
                        width: 110,
                        height: 110,
                        margin: "0 auto 25px",
                        borderRadius: "50%",
                        background: "#2196F3",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                    }}
                >
                    <img
                        src="/assets/mucunhan1.png"
                        style={{ width: 55 }}
                    />
                </div>

                <div
                    style={{
                        fontSize: 29,
                        fontWeight: 700,
                        color: "#2d3748"
                    }}
                >
                    Rikkei Education Service
                </div>

                <div
                    style={{
                        color: "gray",
                        margin: "10px 0 30px"
                    }}
                >
                    Vui lòng liên kết để tiếp tục
                </div>

                <button
                    onClick={go}
                    style={{
                        background: "#2196F3",
                        color: "white",
                        border: "none",
                        borderRadius: 15,
                        padding: "15px 32px",
                        fontSize: 15,
                        cursor: "pointer"
                    }}
                >
                    Liên kết ngay
                </button>
            </div>
        </div>
    );
}