// ================= react-face-login/src/App.tsx =================
import { Routes, Route } from "react-router-dom";
import Page1 from "./pages/Page1";
import Page2 from "./pages/Page2";
import FaceLogin from "./pages/FaceLogin";

export default function App() {
    return (
        <Routes>
            <Route path="/" element={<Page1 />} />
            <Route path="/page2" element={<Page2 />} />
            <Route path="/face-login" element={<FaceLogin />} />
        </Routes>
    );
}