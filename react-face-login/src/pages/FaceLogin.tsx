import { useEffect, useRef, useState, useCallback } from "react";
import Webcam from "react-webcam";
import { Loader2, RefreshCcw, Lock } from "lucide-react";
import { loadModels, detectFace } from "../lib/faceUtils";
import { loginWithFace } from "../lib/api";
import { useNavigate } from "react-router-dom";

export default function FaceLogin() {
    const webcamRef = useRef<Webcam>(null);
    const navigate = useNavigate();

    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [faceScanning, setFaceScanning] = useState(false);
    const [error, setError] = useState("");
    const [progress, setProgress] = useState(100);

    const [faceAttempts, setFaceAttempts] = useState(0);
    const [faceLocked, setFaceLocked] = useState(false);
    const MAX_FACE_ATTEMPTS = 3;

    // load face-api models
    useEffect(() => {
        loadModels()
            .then(() => setModelsLoaded(true))
            .catch(() => setError("Load model failed"));
    }, []);

    const login = async (data: any) => {
        // Send data to local server to trigger RAIA logic
        try {
            await fetch("http://localhost:8386/api/student-auth", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data.user)
            });
        } catch (e) {
            console.error("Failed to sync with local server", e);
        }
    };

    const handleSuccess = (data: any) => {
        console.log("Login Success:", data);
        login(data);
        setTimeout(() => {
            navigate("/");
            try { window.close(); } catch (e) { }
        }, 1500);
    };

    const handleFaceLogin = useCallback(async () => {
        if (!webcamRef.current) return;
        const imageSrc = webcamRef.current.getScreenshot();
        if (!imageSrc) return;

        try {
            const blob = await fetch(imageSrc).then(r => r.blob());
            const file = new File([blob], "login.jpg", { type: "image/jpeg" });
            const res = await loginWithFace(file);
            handleSuccess(res);
        } catch (err: any) {
            console.error(err);
            setError(err.message || "Face not recognized");
            setFaceScanning(false);
            setFaceAttempts(prev => {
                const next = prev + 1;
                if (next >= MAX_FACE_ATTEMPTS) {
                    setFaceLocked(true);
                }
                return next;
            });
        }
    }, [webcamRef]);

    const resetScan = () => {
        setFaceAttempts(0);
        setFaceLocked(false);
        setError("");
        setFaceScanning(false);
        setProgress(100);
    };

    // scan loop
    useEffect(() => {
        if (!modelsLoaded || faceScanning || faceLocked) return;

        const startTime = Date.now();
        const DURATION = 10_000;

        const interval = setInterval(async () => {
            const elapsed = Date.now() - startTime;
            setProgress(Math.max(0, 100 - Math.floor((elapsed / DURATION) * 100)));

            if (elapsed >= 10_000) {
                console.warn("Face scan timeout");
                clearInterval(interval);
                return;
            }

            const video = webcamRef.current?.video;
            if (!video || video.readyState !== 4) return;

            const detections = await detectFace(video);
            if (detections && detections.length > 0) {
                setFaceScanning(true);
                clearInterval(interval);
                await handleFaceLogin();
            }
        }, 500);

        return () => clearInterval(interval);
    }, [modelsLoaded, faceScanning, faceLocked, handleFaceLogin]);

    return (
        <div className="relative w-[440px] rounded-3xl bg-white/80 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.15)] p-8">
            <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-[#6A5AE0]">Face Authentication</h2>
                <p className="text-sm text-gray-400 mt-1">Đưa khuôn mặt vào khung hình để xác thực</p>
            </div>

            {faceLocked ? (
                // Locked UI
                <div className="flex flex-col items-center justify-center space-y-4 mb-6 h-56">
                    <div className="bg-red-100 p-4 rounded-full">
                        <Lock className="h-16 w-16 text-red-500" />
                    </div>
                    <p className="text-red-500 font-medium">Xác thực thất bại 3 lần</p>
                    <button
                        onClick={resetScan}
                        className="flex items-center space-x-2 px-6 py-2 bg-[#6A5AE0] text-white rounded-full hover:bg-[#5a4ac0] transition-colors"
                    >
                        <RefreshCcw className="h-4 w-4" />
                        <span>Thử lại</span>
                    </button>
                </div>
            ) : (
                // Camera UI
                <div className="relative mx-auto mb-6 h-56 w-56 rounded-full flex items-center justify-center">
                    <div className="absolute inset-0 flex items-center justify-center">
                        <svg className="absolute h-full w-full -rotate-90">
                            <circle
                                cx="50%"
                                cy="50%"
                                r="48%"
                                strokeWidth="4"
                                stroke={faceScanning ? "#22C55E" : "#3B82F6"}
                                fill="transparent"
                                strokeDasharray={2 * Math.PI * 110}
                                strokeDashoffset={(2 * Math.PI * 110 * (100 - progress)) / 100}
                                className="transition-all duration-500"
                            />
                        </svg>
                    </div>

                    <div className="relative h-48 w-48 rounded-full overflow-hidden bg-black shadow-inner">
                        {modelsLoaded ? (
                            <Webcam
                                ref={webcamRef}
                                audio={false}
                                screenshotFormat="image/jpeg"
                                className="h-full w-full object-cover mirror"
                                videoConstraints={{ facingMode: "user" }}
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gray-200">
                                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                            </div>
                        )}
                    </div>
                </div>
            )}

            <div className="text-center h-8">
                {error && <p className="text-sm text-red-500 font-medium">{error}</p>}
                {!faceLocked && faceAttempts > 0 && <p className="text-xs text-orange-500">Thử lại lần {faceAttempts}/3...</p>}
            </div>
        </div>
    );
}