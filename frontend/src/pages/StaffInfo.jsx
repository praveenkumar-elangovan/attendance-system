import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { FaEdit, FaTrash, FaSave, FaTimes } from "react-icons/fa";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { toDateString } from "../utils/date";

const STATUSES = [
    { key: "present", label: "Present" },
    { key: "absent", label: "Absent" },
    { key: "leave", label: "Leave" },
    { key: "od", label: "OD" },
    { key: "wellness", label: "Wellness" },
];

const EMPTY_EDIT = { name: "", department: "" };

// "2025-11-29" -> "29" (month view) or "29/11/2025" (year and all views)
const formatDate = (iso, mode) => {
    const [y, m, d] = iso.split("-");
    return mode === "month" ? String(Number(d)) : `${d}/${m}/${y}`;
};

export default function StaffInfo() {
    const { isStaff } = useAuth();
    const [staffList, setStaffList] = useState([]);
    const [records, setRecords] = useState([]);
    const [mode, setMode] = useState("month"); // month | year | all
    const [month, setMonth] = useState(() => toDateString(new Date()).slice(0, 7)); // "2026-12"
    const [year, setYear] = useState(() => new Date().getFullYear());
    const [editId, setEditId] = useState(null);
    const [editData, setEditData] = useState(EMPTY_EDIT);

    const loadStaff = useCallback(async () => {
        try {
            const res = await api.get("/staff");
            setStaffList(res.data);
        } catch {
            toast.error("Could not load staff");
        }
    }, []);

    const loadRecords = useCallback(async () => {
        let from;
        let to;
        if (mode === "month") {
            const [y, m] = month.split("-").map(Number);
            const lastDay = new Date(y, m, 0).getDate();
            from = `${month}-01`;
            to = `${month}-${String(lastDay).padStart(2, "0")}`;
        } else if (mode === "year") {
            from = `${year}-01-01`;
            to = `${year}-12-31`;
        } else {
            from = "2000-01-01";
            to = "2100-12-31";
        }

        try {
            const res = await api.get("/attendance/range", { params: { from, to } });
            setRecords(res.data);
        } catch {
            toast.error("Could not load attendance");
        }
    }, [mode, month, year]);

    useEffect(() => {
        loadStaff();
    }, [loadStaff]);

    useEffect(() => {
        loadRecords();
    }, [loadRecords]);

    // staff_id -> { present: [dates], absent: [dates], ... }
    const grouped = useMemo(() => {
        const map = {};
        records.forEach((r) => {
            if (!map[r.staff_id]) {
                map[r.staff_id] = { present: [], absent: [], leave: [], od: [], wellness: [] };
            }
            if (map[r.staff_id][r.status]) {
                map[r.staff_id][r.status].push(r.date);
            }
        });
        return map;
    }, [records]);

    const startEdit = (s) => {
        setEditId(s.id);
        setEditData({ name: s.name, department: s.department || "" });
    };

    const saveEdit = async () => {
        if (!editData.name.trim()) return toast.error("Name is required");
        try {
            await api.put(`/staff/${editId}`, editData);
            toast.success("Updated");
            setEditId(null);
            loadStaff();
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not update");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this staff? Their attendance will also be deleted.")) return;
        try {
            await api.delete(`/staff/${id}`);
            toast.success("Deleted");
            await Promise.all([loadStaff(), loadRecords()]);
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not delete");
        }
    };

    return (
        <div>
            <div className="page-header">
                <h1>Staff Information</h1>
                <div className="header-right">
                    <select value={mode} onChange={(e) => setMode(e.target.value)}>
                        <option value="month">Month</option>
                        <option value="year">Year</option>
                        <option value="all">All time</option>
                    </select>

                    {mode === "month" && (
                        <input
                            type="month"
                            value={month}
                            onChange={(e) => e.target.value && setMonth(e.target.value)}
                        />
                    )}

                    {mode === "year" && (
                        <input
                            type="number"
                            min="2000"
                            max="2100"
                            value={year}
                            onChange={(e) => e.target.value && setYear(Number(e.target.value))}
                            style={{ width: 90 }}
                        />
                    )}
                </div>
            </div>

            <div className="card table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Department</th>
                            {STATUSES.map((st) => (
                                <th key={st.key}>{st.label} (Total / Dates)</th>
                            ))}
                            {isStaff && <th>Actions</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {staffList.length === 0 && (
                            <tr>
                                <td colSpan={isStaff ? 8 : 7} className="muted">No staff yet</td>
                            </tr>
                        )}

                        {staffList.map((s) => {
                            const data = grouped[s.id] || {};
                            const isEditing = editId === s.id;

                            return (
                                <tr key={s.id}>
                                    <td>
                                        {isEditing ? (
                                            <input
                                                value={editData.name}
                                                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                                            />
                                        ) : (
                                            s.name
                                        )}
                                    </td>
                                    <td>
                                        {isEditing ? (
                                            <input
                                                value={editData.department}
                                                onChange={(e) =>
                                                    setEditData({ ...editData, department: e.target.value })
                                                }
                                            />
                                        ) : (
                                            s.department
                                        )}
                                    </td>

                                    {STATUSES.map((st) => {
                                        const dates = data[st.key] || [];
                                        return (
                                            <td key={st.key}>
                                                <strong>{dates.length}</strong>
                                                <div className="muted small">
                                                    {dates.length
                                                        ? dates.map((d) => formatDate(d, mode)).join(", ")
                                                        : "-"}
                                                </div>
                                            </td>
                                        );
                                    })}

                                    {isStaff && (
                                        <td className="actions">
                                            {isEditing ? (
                                                <>
                                                    <button className="icon-btn" onClick={saveEdit} title="Save">
                                                        <FaSave />
                                                    </button>
                                                    <button className="icon-btn" onClick={() => setEditId(null)} title="Cancel">
                                                        <FaTimes />
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button className="icon-btn" onClick={() => startEdit(s)} title="Edit">
                                                        <FaEdit />
                                                    </button>
                                                    <button
                                                        className="icon-btn danger"
                                                        onClick={() => handleDelete(s.id)}
                                                        title="Delete"
                                                    >
                                                        <FaTrash />
                                                    </button>
                                                </>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}