import { Router } from 'express';
import { pool } from '../db.js';

const router = Router();

const ALLOWED_STATUSES = new Set(['active', 'inactive', 'graduated']);

function validateStudentPayload(body, isPartial = false) {
  const errors = [];
  const data = {};

  if (!isPartial || body.student_code !== undefined) {
    const code = String(body.student_code ?? '').trim();
    if (!code) errors.push('Student code is required.');
    else data.student_code = code;
  }

  if (!isPartial || body.first_name !== undefined) {
    const first = String(body.first_name ?? '').trim();
    if (!first) errors.push('First name is required.');
    else data.first_name = first;
  }

  if (!isPartial || body.last_name !== undefined) {
    const last = String(body.last_name ?? '').trim();
    if (!last) errors.push('Last name is required.');
    else data.last_name = last;
  }

  if (!isPartial || body.email !== undefined) {
    const email = String(body.email ?? '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push('A valid email address is required.');
    } else {
      data.email = email;
    }
  }

  if (body.phone !== undefined) {
    data.phone = String(body.phone ?? '').trim() || null;
  }

  if (!isPartial || body.course !== undefined) {
    const course = String(body.course ?? '').trim();
    if (!course) errors.push('Course is required.');
    else data.course = course;
  }

  if (!isPartial || body.year_level !== undefined) {
    const year = Number(body.year_level ?? 1);
    if (!Number.isInteger(year) || year < 1 || year > 6) {
      errors.push('Year level must be an integer between 1 and 6.');
    } else {
      data.year_level = year;
    }
  }

  if (!isPartial || body.gpa !== undefined) {
    const rawGpa = body.gpa === '' || body.gpa === null || body.gpa === undefined ? 0 : Number(body.gpa);
    if (Number.isNaN(rawGpa) || rawGpa < 0 || rawGpa > 4) {
      errors.push('GPA must be between 0.00 and 4.00.');
    } else {
      data.gpa = Number(rawGpa.toFixed(2));
    }
  }

  if (!isPartial || body.status !== undefined) {
    const status = String(body.status ?? 'active').trim().toLowerCase();
    if (!ALLOWED_STATUSES.has(status)) {
      errors.push('Status must be active, inactive, or graduated.');
    } else {
      data.status = status;
    }
  }

  if (body.enrolled_at !== undefined && body.enrolled_at !== '') {
    data.enrolled_at = body.enrolled_at;
  } else if (!isPartial) {
    data.enrolled_at = new Date().toISOString().slice(0, 10);
  }

  return { errors, data };
}

router.get('/stats', async (_req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'active')::int AS active,
        COUNT(*) FILTER (WHERE status = 'graduated')::int AS graduated,
        COUNT(*) FILTER (WHERE status = 'inactive')::int AS inactive,
        COALESCE(ROUND(AVG(gpa), 2), 0)::float AS avg_gpa,
        COUNT(DISTINCT course)::int AS total_courses
      FROM students
    `);
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { search = '', course = '', status = '' } = req.query;
    const conditions = [];
    const params = [];

    if (search.trim()) {
      params.push(`%${search.trim()}%`);
      const idx = params.length;
      conditions.push(
        `(student_code ILIKE $${idx} OR first_name ILIKE $${idx} OR last_name ILIKE $${idx} OR email ILIKE $${idx} OR course ILIKE $${idx})`
      );
    }

    if (course.trim() && course !== 'all') {
      params.push(course.trim());
      conditions.push(`course = $${params.length}`);
    }

    if (status.trim() && status !== 'all') {
      params.push(status.trim().toLowerCase());
      conditions.push(`status = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT id, student_code, first_name, last_name, email, phone, course, year_level, gpa::float AS gpa, status, enrolled_at, created_at, updated_at
       FROM students
       ${whereClause}
       ORDER BY id DESC`,
      params
    );

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid student ID.' });
    }

    const result = await pool.query(
      `SELECT id, student_code, first_name, last_name, email, phone, course, year_level, gpa::float AS gpa, status, enrolled_at, created_at, updated_at
       FROM students WHERE id = $1`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { errors, data } = validateStudentPayload(req.body, false);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(' ') });
    }

    const result = await pool.query(
      `INSERT INTO students (student_code, first_name, last_name, email, phone, course, year_level, gpa, status, enrolled_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, student_code, first_name, last_name, email, phone, course, year_level, gpa::float AS gpa, status, enrolled_at, created_at, updated_at`,
      [
        data.student_code,
        data.first_name,
        data.last_name,
        data.email,
        data.phone ?? null,
        data.course,
        data.year_level,
        data.gpa,
        data.status,
        data.enrolled_at,
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A student with that student code or email already exists.' });
    }
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid student ID.' });
    }

    const { errors, data } = validateStudentPayload(req.body, false);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(' ') });
    }

    const result = await pool.query(
      `UPDATE students
       SET student_code = $1,
           first_name = $2,
           last_name = $3,
           email = $4,
           phone = $5,
           course = $6,
           year_level = $7,
           gpa = $8,
           status = $9,
           enrolled_at = $10,
           updated_at = NOW()
       WHERE id = $11
       RETURNING id, student_code, first_name, last_name, email, phone, course, year_level, gpa::float AS gpa, status, enrolled_at, created_at, updated_at`,
      [
        data.student_code,
        data.first_name,
        data.last_name,
        data.email,
        data.phone ?? null,
        data.course,
        data.year_level,
        data.gpa,
        data.status,
        data.enrolled_at,
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A student with that student code or email already exists.' });
    }
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid student ID.' });
    }

    const result = await pool.query('DELETE FROM students WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

export default router;
