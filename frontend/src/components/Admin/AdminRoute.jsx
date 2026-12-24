import { Navigate, Outlet } from "react-router-dom";
import Cookies from "js-cookie";

const AdminRoute = () => {
    const token = Cookies.get("token");
    const role = Cookies.get("role");

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (role !== "admin") {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
};

export default AdminRoute;