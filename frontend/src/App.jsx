import { BrowserRouter, Routes, Route } from "react-router-dom";

import Application from "./components/Application";
import Login from "./components/Login";
import Register from "./components/Register";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/Admin/AdminRoute";
import AdminDashboard from "./components/Admin";

import "./index.css";

function App() {
    return (
        <BrowserRouter>
            <Routes>

                {/* Public routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Associate routes */}
                <Route element={<ProtectedRoute />}>
                    <Route path="/" element={<Application />} />
                </Route>

                {/* Admin routes */}
                <Route element={<AdminRoute />}>
                    <Route path="/admin" element={<AdminDashboard />} />
                </Route>

            </Routes>
        </BrowserRouter>
    );
}

export default App;