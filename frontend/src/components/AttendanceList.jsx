import { useState } from "react";
import { FaEdit, FaSave, FaTimes, FaTrash, FaPlus } from "react-icons/fa";

const GROUPS = [
    { key: "present", title: "Present" },
    { key: "absent", title: "Absent" },
    { key: "leave", title: "Leave" },
    { key: "od", title: "OD (On Duty)" },
    { key: "wellness", title: "Wellness Activities" },
];

export default function AttendanceList({
    records,
    notMarked,
    canEdit,
    activeFilter,
    onUpdate,
    onDelete,
    onQuickSelectStaff,
}) {
    const [editId, setEditId] = useState(null);
    const [editForm, setEditForm] = useState({ status: "present", remarks: "" });

    const visibleGroups = activeFilter === "all"
        ? GROUPS
        : GROUPS.filter((g) => g.key === activeFilter);

    const startEdit = (record) => {
        setEditId(record.id);
        setEditForm({
            status: record.status,
            remarks: record.remarks || "",
        });
    };

    const handleSaveEdit = async (id) => {
        const ok = await onUpdate(id, editForm);
        if (ok) {
            setEditId(null);
        }
    };

    return (
        <div className="groups">
            {visibleGroups.map((g) => {
                const items = records.filter((r) => r.status === g.key);
                return (
                    <div key={g.key} className={`group group-${g.key}`}>
                        <h3>
                            {g.title} <span className="count">{items.length}</span>
                        </h3>
                        {items.length === 0 && <p className="muted small">No staff in this category</p>}
                        {items.map((r) =>
                            editId === r.id ? (
                                <div key={r.id} className="row row-editing">
                                    <div className="row-edit-info">
                                        <strong>{r.staff_name}</strong>
                                        {r.staff_department && (
                                            <span className="muted small"> ({r.staff_department})</span>
                                        )}
                                    </div>
                                    <div className="row-edit-fields">
                                        <select
                                            value={editForm.status}
                                            onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                                        >
                                            <option value="present">Present</option>
                                            <option value="absent">Absent</option>
                                            <option value="leave">Leave</option>
                                            <option value="od">OD (On Duty)</option>
                                            <option value="wellness">Wellness</option>
                                        </select>
                                        <input
                                            placeholder="Remarks (optional)"
                                            value={editForm.remarks}
                                            onChange={(e) => setEditForm({ ...editForm, remarks: e.target.value })}
                                        />
                                        <button
                                            type="button"
                                            className="icon-btn"
                                            onClick={() => handleSaveEdit(r.id)}
                                            title="Save changes"
                                        >
                                            <FaSave />
                                        </button>
                                        <button
                                            type="button"
                                            className="icon-btn"
                                            onClick={() => setEditId(null)}
                                            title="Cancel"
                                        >
                                            <FaTimes />
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div key={r.id} className="row">
                                    <div>
                                        <strong>{r.staff_name}</strong>
                                        {r.staff_department && (
                                            <span className="muted small"> · {r.staff_department}</span>
                                        )}
                                        {r.remarks && <div className="muted small">{r.remarks}</div>}
                                    </div>
                                    {canEdit && (
                                        <div className="row-actions">
                                            <select
                                                aria-label={`Change status for ${r.staff_name}`}
                                                value={r.status}
                                                onChange={(e) => onUpdate(r.id, { status: e.target.value })}
                                            >
                                                <option value="present">Present</option>
                                                <option value="absent">Absent</option>
                                                <option value="leave">Leave</option>
                                                <option value="od">OD (On Duty)</option>
                                                <option value="wellness">Wellness</option>
                                            </select>
                                            <button
                                                type="button"
                                                className="icon-btn"
                                                onClick={() => startEdit(r)}
                                                title="Edit record"
                                            >
                                                <FaEdit />
                                            </button>
                                            <button
                                                type="button"
                                                className="icon-btn danger"
                                                onClick={() => onDelete(r.id)}
                                                title="Delete record"
                                            >
                                                <FaTrash />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )
                        )}
                    </div>
                );
            })}

            {activeFilter === "all" && (
                <div className="group group-none">
                    <h3>
                        Not Marked <span className="count">{notMarked.length}</span>
                    </h3>
                    {notMarked.length === 0 && <p className="muted small">Everyone is marked for this day</p>}
                    {notMarked.map((s) => (
                        <div key={s.id} className="row">
                            <div>
                                <strong>{s.name}</strong>
                                {s.department && <span className="muted small"> · {s.department}</span>}
                            </div>
                            {canEdit && (
                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline"
                                    onClick={() => onQuickSelectStaff(s.id)}
                                >
                                    <FaPlus /> Mark
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
