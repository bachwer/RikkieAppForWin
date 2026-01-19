import { useEffect, useState } from "react";

export default function Page2() {
    const [data, setData] = useState<any>(null);
    const [examStatus, setExamStatus] = useState("Đang đợi lệnh");

    useEffect(() => {
        // Initial Fetch User Data
        (async () => {
            // @ts-ignore
            const port = await window.authAPI.getServerPort();
            const res = await fetch(`http://localhost:${port}/api/student-data`);
            setData(await res.json());
        })();

        // Poll Exam Status
        const interval = setInterval(async () => {
            try {
                // @ts-ignore
                const port = await window.authAPI.getServerPort();
                const res = await fetch(`http://localhost:${port}/api/exam-status`);
                const json = await res.json();
                if (json.status) {
                    setExamStatus(json.status);
                }
            } catch (e) {
                console.error("Failed to fetch status", e);
            }
        }, 3000);

        return () => clearInterval(interval);
    }, []);

    if (!data) return null;

    const isOffline = examStatus === "Đang đợi lệnh";

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#6B7BE8] via-[#8B6BD9] to-[#D58BF3] p-8">

            {/* ================= HEADER ================= */}
            <div className="mx-auto mb-8 flex w-full max-w-6xl justify-center rounded-3xl bg-white px-10 py-6 shadow-xl">
                <div className="flex flex-col items-center gap-3">
                    <div className="flex items-center gap-3">
                        <img src="/assets/mucunhan1.png" className="h-10 w-10" />
                        <div>
                            <div className="text-2xl font-bold text-[#6A5AE0]">
                                Rikkei Education
                            </div>
                            <div className="text-sm text-[#8B9AB5]">
                                Hệ thống giám sát thi trực tuyến
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="text-[#8B9AB5]">Trạng thái:</span>
                        <span className="rounded-full bg-[#22C55E] px-5 py-1 text-sm font-semibold text-white shadow-md">
                            {examStatus}
                        </span>
                    </div>
                </div>

                <img
                    src="/assets/logout.svg"
                    alt="logout"
                    className="absolute right-20 top-20 text-red-600 h-5 w-5 cursor-pointer opacity-70 hover:opacity-100"
                    onClick={async () => {
                        try {
                            // gọi preload → main để reset payload
                            if (window.authAPI?.logout) {
                                await window.authAPI.logout();
                            }

                            // quay về Page1
                            window.location.href = "/";
                        } catch (e) {
                            console.error("Logout failed", e);
                            window.location.href = "/";
                        }
                    }}
                />
            </div>

            {/* ================= CONTENT ================= */}
            <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8">

                {/* STUDENT CARD */}
                <div className="rounded-3xl bg-white p-8 shadow-xl">
                    <div className="mb-6 text-center items-center gap-3 rounded-xl bg-[#F4F6FF] px-4 py-3 text-[#6A5AE0] font-semibold">
                        👤 Thông Tin Sinh Viên
                    </div>

                    <div className="mx-auto mb-6 flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-white via-[#EEF1FF] to-[#E0E7FF] shadow-inner">
                        <img
                            src={data.avatar}
                            className="h-28 w-28 rounded-full object-cover"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="rounded-xl bg-[#F7F9FF] p-4">
                            <div className="text-sm text-[#8B9AB5]">Mã sinh viên</div>
                            <div className="font-semibold text-[#1F2937]">
                                {data.studentCode}
                            </div>
                        </div>

                        <div className="rounded-xl bg-[#F7F9FF] p-4">
                            <div className="text-sm text-[#8B9AB5]">Student ID</div>
                            <div className="font-semibold text-[#6A5AE0]">
                                {data.studentId}
                            </div>
                        </div>
                    </div>
                </div>

                {/* SYSTEM CARD */}
                <div className="rounded-3xl bg-white p-8 shadow-xl">
                    <div className="mb-6 text-center  items-center gap-3 rounded-xl bg-[#F4F6FF] px-4 py-3 text-[#6A5AE0] font-semibold">
                        ⚙ Trạng Thái Hệ Thống
                    </div>

                    <div className="text-center mt-10 font-bold text-[#8B9AB5]">
                        Kết Nối Hệ Thống
                    </div>

                    <div className="mt-5 flex justify-center">
                        {isOffline ? (
                            <span className="rounded-lg  bg-[#EF4444] px-6 py-2 text-sm font-semibold text-white shadow-md">
                                ● OFFLINE
                            </span>
                        ) : (
                            <span className="rounded-lg  bg-green-500 px-6 py-2 text-sm font-semibold text-white shadow-md">
                                ● ONLINE
                            </span>
                        )}
                    </div>
                    <div className="text-center mt-10 font-bold text-[#8B9AB5]">
                        Thông Tin Hệ Thống
                    </div>


                </div>

            </div>

            {/* ================= FOOTER ================= */}
            <div className="mx-auto mt-10 flex max-w-6xl flex-col items-center rounded-2xl bg-white py-4 shadow-lg">
                <div className="mb-2 flex gap-3">
                    <span className="rounded-xl bg-[#EEF1FF] px-3 py-1 text-sm font-semibold text-[#6A5AE0]">
                        📱 v1.7.0
                    </span>
                    <span className="rounded-xl bg-[#E9FFE9] px-3 py-1 text-sm font-semibold text-[#22C55E]">
                        🕐 Hôm nay
                    </span>
                </div>

                <div className="text-xs text-[#A0AEC0]">
                    © 2025 Rikkei Education • All rights reserved
                </div>
            </div>
        </div>
    );
}