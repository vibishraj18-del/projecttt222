import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createStudent,
  deleteStudent,
  fetchStats,
  fetchStudents,
  updateStudent,
} from './api';
import { StatsGrid } from './components/StatsGrid';
import { StudentModal } from './components/StudentModal';

export default function App() {
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, graduated: 0, inactive: 0, avg_gpa: 0 });
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 3000);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [studentList, statsData] = await Promise.all([
        fetchStudents({ search, course: courseFilter, status: statusFilter }),
        fetchStats(),
      ]);
      setStudents(studentList);
      setStats(statsData);
    } catch (err) {
      setError(err.message || 'Failed to load student records.');
    } finally {
      setLoading(false);
    }
  }, [search, courseFilter, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadData();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const courses = useMemo(() => {
    const unique = new Set(students.map((s) => s.course).filter(Boolean));
    return ['all', ...Array.from(unique).sort()];
  }, [students]);

  function openAddModal() {
    setEditingStudent(null);
    setModalOpen(true);
  }

  function openEditModal(student) {
    setEditingStudent(student);
    setModalOpen(true);
  }

  async function handleSave(payload) {
    setSaving(true);
    try {
      if (editingStudent) {
        await updateStudent(editingStudent.id, payload);
        showToast('Student updated successfully.');
      } else {
        await createStudent(payload);
        showToast('Student added successfully.');
      }
      setModalOpen(false);
      setEditingStudent(null);
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(student) {
    const confirmed = window.confirm(
      `Delete ${student.first_name} ${student.last_name} (${student.student_code})?`
    );
    if (!confirmed) return;

    try {
      await deleteStudent(student.id);
      showToast('Student deleted.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Academic Directory</p>
          <h1>Student Management System</h1>
        </div>
        <button type="button" className="btn-primary" onClick={openAddModal}>
          + Add Student
        </button>
      </header>

      {toast && <div className="toast">{toast}</div>}

      <StatsGrid stats={stats} />

      <section className="panel">
        <div className="toolbar">
          <input
            type="search"
            className="search-input"
            placeholder="Search by code, name, email, or course..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
            {courses.map((course) => (
              <option key={course} value={course}>
                {course === 'all' ? 'All Courses' : course}
              </option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="graduated">Graduated</option>
          </select>
        </div>

        {error && <div className="alert-error">{error}</div>}

        {loading ? (
          <div className="empty-state">Loading student records...</div>
        ) : students.length === 0 ? (
          <div className="empty-state">
            No students match your current filter. Click <strong>+ Add Student</strong> to create one.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Year</th>
                  <th>GPA</th>
                  <th>Status</th>
                  <th>Enrolled</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id}>
                    <td className="mono">{student.student_code}</td>
                    <td>
                      <div className="student-name">
                        {student.first_name} {student.last_name}
                      </div>
                      <div className="student-sub">{student.email}</div>
                    </td>
                    <td>{student.course}</td>
                    <td>Year {student.year_level}</td>
                    <td>{Number(student.gpa ?? 0).toFixed(2)}</td>
                    <td>
                      <span className={`badge badge-${student.status}`}>{student.status}</span>
                    </td>
                    <td>{String(student.enrolled_at).slice(0, 10)}</td>
                    <td className="actions-col">
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => openEditModal(student)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-link danger"
                        onClick={() => handleDelete(student)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <StudentModal
        isOpen={modalOpen}
        student={editingStudent}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        saving={saving}
      />
    </div>
  );
}
