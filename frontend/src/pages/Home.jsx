import { useCallback, useEffect, useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import toast from "react-hot-toast";
import { FaSignOutAlt } from "react-icons/fa";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { toDateString } from "../utils/date";
import AttendanceList from "../components/AttendanceList";

const EMPTY_SUMMARY = {
    total_staff: 0,
    total_marked: 0,
    not_marked: 0,
    counts: {
        present: 0,
        absent: 0,
        leave: 0,
        od: 0,
        wellness: 0,
    },
};

const SUMMARY_CARDS = [
    { key: "present", label: "Present", className: "summary-present" },
    { key: "absent", label: "Absent", className: "summary-absent" },
    { key: "leave", label: "On Leave", className: "summary-leave" },
    { key: "od", label: "On OD", className: "summary-od" },
    { key: "wellness", label: "Wellness", className: "summary-wellness" },
];

const EMPTY_FORM = { name: "", department: "", status: "present", remarks: "" };

export default function Home() {
    const { isStaff, role, email, logout } = useAuth();
    const [date, setDate] = useState(new Date());
    const [activeMonth, setActiveMonth] = useState(() => ({
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1,
    }));
    const [records, setRecords] = useState([]);
    const [summary, setSummary] = useState(EMPTY_SUMMARY);
    const [monthDays, setMonthDays] = useState({});
    const [staffList, setStaffList] = useState([]);
    const [statusFilter, setStatusFilter] = useState("all");
    const [form, setForm] = useState(EMPTY_FORM);

    const dateString = toDateString(date);

    const loadStaff = useCallback(async () => {
        try {
            const res = await api.get("/staff");
            setStaffList(res.data);
        } catch {
            toast.error("Could not load staff");
        }
    }, []);

    const loadDayData = useCallback(async () => {
        try {
            const [attRes, sumRes] = await Promise.all([
                api.get("/attendance", { params: { date: dateString } }),
                api.get("/attendance/summary", { params: { date: dateString } }),
            ]);
            setRecords(attRes.data);
            setSummary(sumRes.data);
        } catch {
            toast.error("Could not load attendance");
        }
    }, [dateString]);

    const loadMonthData = useCallback(async () => {
        try {
            const res = await api.get("/attendance/month", {
                params: { year: activeMonth.year, month: activeMonth.month },
            });
            setMonthDays(res.data.days || {});
        } catch {
            // Non-blocking calendar indicator
        }
    }, [activeMonth.year, activeMonth.month]);

    useEffect(() => {
        loadStaff();
    }, [loadStaff]);

    useEffect(() => {
        loadDayData();
    }, [loadDayData]);

    useEffect(() => {
        loadMonthData();
    }, [loadMonthData]);

    const markedIds = records.map((r) => r.staff_id);
    const notMarked = staffList.filter((s) => !markedIds.includes(s.id));

    const handleDateSelect = (nextDate) => {
        setDate(nextDate);
        setActiveMonth({
            year: nextDate.getFullYear(),
            month: nextDate.getMonth() + 1,
        });
    };

    // Type a name: if the staff already exists, fill the department automatically
    const handleNameChange = (e) => {
        const name = e.target.value;
        const old = staffList.find(
            (s) => s.name.toLowerCase() === name.trim().toLowerCase()
        );
        setForm((prev) => ({
            ...prev,
            name,
            department: old ? old.department || "" : prev.department,
        }));
    };

    // One Add button: create staff (if new) + save attendance
    const handleMark = async (e) => {
        e.preventDefault();
        const name = form.name.trim();
        const department = form.department.trim();
        if (!name) return toast.error("Staff name is required");

        try {
            let staff = staffList.find(
                (s) =>
                    s.name.toLowerCase() === name.toLowerCase() &&
                    (s.department || "").toLowerCase() === department.toLowerCase()
            );

            if (!staff) {
                const res = await api.post("/staff", { name, department });
                staff = res.data;
                await loadStaff();
            }

            await api.post("/attendance", {
                staff_id: Number(staff.id),
                date: dateString,
                status: form.status,
                remarks: form.remarks,
            });

            toast.success("Attendance added");
            setForm(EMPTY_FORM);
            await Promise.all([loadDayData(), loadMonthData()]);
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not add attendance");
        }
    };

    const handleUpdateRecord = async (id, payload) => {
        try {
            await api.put(`/attendance/${id}`, payload);
            toast.success("Attendance updated");
            await Promise.all([loadDayData(), loadMonthData()]);
            return true;
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not update");
            return false;
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this attendance record?")) return;
        try {
            await api.delete(`/attendance/${id}`);
            toast.success("Attendance deleted");
            await Promise.all([loadDayData(), loadMonthData()]);
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not delete");
        }
    };

    return (
        <div>
            <div className="page-header">
                <h1>Staff Attendance Calendar</h1>
                <div className="header-right">
                    {email && <span className="muted small">{email}</span>}
                    <span className="badge">{role === "staff" ? "Staff" : "HOD (view only)"}</span>
                    <button className="btn btn-outline" onClick={logout}>
                        <FaSignOutAlt /> Logout
                    </button>
                </div>
            </div>

            <div className="home-grid">
                <div className="card">
                    <Calendar
                        onChange={handleDateSelect}
                        value={date}
                        onActiveStartDateChange={({ activeStartDate }) => {
                            if (activeStartDate) {
                                setActiveMonth({
                                    year: activeStartDate.getFullYear(),
                                    month: activeStartDate.getMonth() + 1,
                                });
                            }
                        }}
                        tileContent={({ date: tileDate, view }) => {
                            if (view !== "month") return null;
                            const key = toDateString(tileDate);
                            const info = monthDays[key];
                            if (!info || !info.total) return null;
                            return <span className="cal-dot" title={`${info.total} attendance record(s)`} />;
                        }}
                    />
                    <p className="muted small" style={{ marginTop: 12, marginBottom: 0 }}>
                        Click any date to view its attendance summary and manage records. Dots indicate dates with recorded attendance.
                    </p>
                </div>

                <div className="card">
                    <div className="day-header">
                        <div>
                            <h2>Attendance on {dateString}</h2>
                            <p className="muted small" style={{ margin: "4px 0 0" }}>
                                Total Staff: <strong>{summary.total_staff}</strong> · Marked:{" "}
                                <strong>{summary.total_marked}</strong> · Not Marked:{" "}
                                <strong>{summary.not_marked}</strong>
                            </p>
                        </div>
                        {statusFilter !== "all" && (
                            <button
                                type="button"
                                className="btn btn-sm btn-outline"
                                onClick={() => setStatusFilter("all")}
                            >
                                Show All Categories
                            </button>
                        )}
                    </div>

                    <div className="summary-grid">
                        {SUMMARY_CARDS.map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                className={`summary-card ${item.className} ${statusFilter === item.key ? "summary-active" : ""
                                    }`}
                                onClick={() =>
                                    setStatusFilter((prev) => (prev === item.key ? "all" : item.key))
                                }
                                title={`Click to filter ${item.label}`}
                            >
                                <span className="summary-count">{summary.counts?.[item.key] ?? 0}</span>
                                <span className="summary-label">{item.label}</span>
                            </button>
                        ))}
                    </div>

                    {isStaff && (
                        <div className="entry-section">
                            <h3>Add Attendance</h3>
                            <form className="mark-form" onSubmit={handleMark}>
                                <input
                                    list="staff-names"
                                    placeholder="Staff name *"
                                    value={form.name}
                                    onChange={handleNameChange}
                                />
                                <datalist id="staff-names">
                                    {staffList.map((s) => (
                                        <option key={s.id} value={s.name} />
                                    ))}
                                </datalist>

                                <input
                                    placeholder="Department"
                                    value={form.department}
                                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                                />

                                <select
                                    value={form.status}
                                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                                >
                                    <option value="present">Present</option>
                                    <option value="absent">Absent</option>
                                    <option value="leave">Leave</option>
                                    <option value="od">OD (On Duty)</option>
                                    <option value="wellness">Wellness</option>
                                </select>

                                <input
                                    type="date"
                                    value={dateString}
                                    onChange={(e) =>
                                        e.target.value &&
                                        handleDateSelect(new Date(e.target.value + "T00:00:00"))
                                    }
                                />

                                <input
                                    placeholder="Remarks (optional)"
                                    value={form.remarks}
                                    onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                                />

                                <button className="btn" type="submit">
                                    Add
                                </button>
                            </form>
                        </div>
                    )}

                    <AttendanceList
                        records={records}
                        notMarked={notMarked}
                        canEdit={isStaff}
                        activeFilter={statusFilter}
                        onUpdate={handleUpdateRecord}
                        onDelete={handleDelete}
                        onQuickSelectStaff={(staffId) => {
                            const s = staffList.find((x) => x.id === staffId);
                            if (s) {
                                setForm((prev) => ({
                                    ...prev,
                                    name: s.name,
                                    department: s.department || "",
                                }));
                            }
                        }}
                    />
                </div>
            </div>
        </div>
    );
}