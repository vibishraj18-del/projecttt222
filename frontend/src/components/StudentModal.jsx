import { useEffect, useState } from 'react';

const EMPTY_FORM = {
  student_code: '',
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  course: 'Computer Science',
  year_level: 1,
  gpa: '3.50',
  status: 'active',
  enrolled_at: new Date().toISOString().slice(0, 10),
};

export function StudentModal({ isOpen, student, onClose, onSave, saving }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (student) {
      setForm({
        student_code: student.student_code || '',
        first_name: student.first_name || '',
        last_name: student.last_name || '',
        email: student.email || '',
        phone: student.phone || '',
        course: student.course || 'Computer Science',
        year_level: student.year_level ?? 1,
        gpa: student.gpa !== undefined && student.gpa !== null ? String(student.gpa) : '0.00',
        status: student.status || 'active',
        enrolled_at: student.enrolled_at ? String(student.enrolled_at).slice(0, 10) : new Date().toISOString().slice(0, 10),
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        enrolled_at: new Date().toISOString().slice(0, 10),
      });
    }
  }, [isOpen, student]);

  if (!isOpen) return null;

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.student_code.trim() || !form.first_name.trim() || !form.last_name.trim() || !form.email.trim() || !form.course.trim()) {
      setError('Please fill in all required fields.');
      return;
    }

    try {
      await onSave({
        ...form,
        year_level: Number(form.year_level),
        gpa: Number(form.gpa || 0),
      });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="student-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="student-modal-title">{student ? 'Edit Student' : 'Add Student'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="alert-error">{error}</div>}

          <div className="form-grid">
            <label>
              <span>Student Code *</span>
              <input
                type="text"
                value={form.student_code}
                onChange={(e) => updateField('student_code', e.target.value)}
                placeholder="STU-1006"
                required
              />
            </label>

            <label>
              <span>Status *</span>
              <select value={form.status} onChange={(e) => updateField('status', e.target.value)}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="graduated">Graduated</option>
              </select>
            </label>

            <label>
              <span>First Name *</span>
              <input
                type="text"
                value={form.first_name}
                onChange={(e) => updateField('first_name', e.target.value)}
                placeholder="First name"
                required
              />
            </label>

            <label>
              <span>Last Name *</span>
              <input
                type="text"
                value={form.last_name}
                onChange={(e) => updateField('last_name', e.target.value)}
                placeholder="Last name"
                required
              />
            </label>

            <label>
              <span>Email *</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="student@university.edu"
                required
              />
            </label>

            <label>
              <span>Phone</span>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="+1-555-0199"
              />
            </label>

            <label>
              <span>Course / Major *</span>
              <input
                type="text"
                value={form.course}
                onChange={(e) => updateField('course', e.target.value)}
                placeholder="Computer Science"
                required
              />
            </label>

            <label>
              <span>Year Level *</span>
              <select value={form.year_level} onChange={(e) => updateField('year_level', Number(e.target.value))}>
                <option value={1}>Year 1</option>
                <option value={2}>Year 2</option>
                <option value={3}>Year 3</option>
                <option value={4}>Year 4</option>
                <option value={5}>Year 5</option>
                <option value={6}>Year 6</option>
              </select>
            </label>

            <label>
              <span>GPA (0.00 - 4.00)</span>
              <input
                type="number"
                step="0.01"
                min="0"
                max="4"
                value={form.gpa}
                onChange={(e) => updateField('gpa', e.target.value)}
              />
            </label>

            <label>
              <span>Enrolled Date</span>
              <input
                type="date"
                value={form.enrolled_at}
                onChange={(e) => updateField('enrolled_at', e.target.value)}
              />
            </label>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : student ? 'Update Student' : 'Create Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
