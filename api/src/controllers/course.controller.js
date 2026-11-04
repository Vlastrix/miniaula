import * as lists from '../services/course-list.service.js';
import * as courses from '../services/course.service.js';

export async function catalog(req, res) {
  res.json(await lists.catalog(req.validated.query));
}
export async function categories(req, res) {
  res.json({ data: await lists.categories() });
}
export async function detail(req, res) {
  res.json({ data: await lists.courseDetail(req.validated.params.id) });
}
export async function ownCourses(req, res) {
  res.json(await lists.ownCourses(req.user.id, req.validated.query));
}
export async function editor(req, res) {
  res.json({ data: await courses.editorDetail(req.course.id, req.user.id) });
}
export async function create(req, res) {
  res.status(201).json({ data: await courses.createCourse(req.user.id, req.validated.body) });
}
export async function update(req, res) {
  res.json({ data: await courses.updateCourse(req.course.id, req.user.id, req.validated.body) });
}
export async function state(req, res) {
  res.json({
    data: await courses.changeState(req.course.id, req.user.id, req.validated.body.estado),
  });
}
export async function remove(req, res) {
  await courses.deleteCourse(req.course.id, req.user.id);
  res.status(204).end();
}
