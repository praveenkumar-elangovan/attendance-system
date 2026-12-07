import { NavLink } from "react-router-dom";
import { FaCalendarAlt, FaUsers } from "react-icons/fa";

export default function Sidebar() {
    return (
        <aside className="sidebar">
            <h2 className="logo">Attendance</h2>
            <nav>
                <NavLink to="/" end className="nav-link">
                    <FaCalendarAlt /> Home
                </NavLink>
                <NavLink to="/staff" className="nav-link">
                    <FaUsers /> Staff Information
                </NavLink>
            </nav>
        </aside>
    );
}
