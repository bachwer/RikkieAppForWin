export const API_URL = "https://server.werchat.io.vn/api";

export async function loginWithFace(file: File): Promise<any> {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${API_URL}/auth/face-login`, {
        method: "POST",
        body: formData,
    });

    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Face login failed");
    }

    return res.json();
}