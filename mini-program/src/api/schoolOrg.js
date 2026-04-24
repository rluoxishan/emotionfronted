/**
 * 学校组织：学院 / 专业 / 年级 / 班级 名称解析
 * 与 pig-ui `api/admin/schoolOrgManage` 路径一致：/admin/school-org/...
 * （在 mini 的 get() 中已带 /admin 前缀，故此处用 /school-org 起头）
 *
 * 若学生 Token 无权限，请在 pig-boot 中为学生开放上述 GET 只读，或提供 /student/school-org/** 只读并改下 ORG_BASE。
 */
import { get } from '@/utils/api.js';

const ORG_BASE = '/school-org';

function unwrap(res) {
  if (res && (res.code === 0 || res.code === 200)) {
    return res.data != null ? res.data : res;
  }
  return null;
}

/** 纯数字或数字字符串，视为库表 ID 而非正式名称 */
export function looksLikeIdOnly(v) {
  if (v == null) return true;
  const s = String(v).trim();
  if (s === '' || s === '—' || s === '-') return true;
  return /^\d+$/.test(s);
}

function labelCollege(d) {
  if (!d) return '';
  return String(d.collegeName || d.name || d.label || '').trim();
}
function labelMajor(d) {
  if (!d) return '';
  return String(d.majorName || d.name || d.label || '').trim();
}
function labelGrade(d) {
  if (!d) return '';
  return String(d.gradeName || d.name || d.label || '').trim();
}
function labelClass(d) {
  if (!d) return '';
  return String(d.className || d.name || d.clazzName || d.label || '').trim();
}

export async function getCollegeById(id) {
  if (id == null || id === '') return null;
  const res = await get(`${ORG_BASE}/college/${encodeURIComponent(String(id))}`);
  return unwrap(res);
}

export async function getMajorById(id) {
  if (id == null || id === '') return null;
  const res = await get(`${ORG_BASE}/major/${encodeURIComponent(String(id))}`);
  return unwrap(res);
}

export async function getGradeById(id) {
  if (id == null || id === '') return null;
  const res = await get(`${ORG_BASE}/grade/${encodeURIComponent(String(id))}`);
  return unwrap(res);
}

export async function getClassById(id) {
  if (id == null || id === '') return null;
  const res = await get(`${ORG_BASE}/class/${encodeURIComponent(String(id))}`);
  return unwrap(res);
}

/**
 * 根据 studentInfo 中的 id 与（可能为数字的）名称字段，解析出展示用文案
 * @param {Record<string, any>|undefined|null} si
 * @returns {Promise<{ college: string, major: string, className: string, grade: string }>}
 */
export async function resolveStudentOrgLabels(si) {
  const empty = {
    college: '暂无数据',
    major: '暂无数据',
    className: '暂无数据',
    grade: '暂无数据',
  };
  if (!si || typeof si !== 'object') return empty;

  const resolveField = async (raw, id, fetcher, labeler) => {
    const r = raw != null ? String(raw).trim() : '';
    if (r && !looksLikeIdOnly(r)) return r;
    if (id != null && id !== '') {
      try {
        const d = await fetcher(id);
        const name = labeler(d);
        if (name) return name;
        if (r) return r;
        return String(id);
      } catch (e) {
        if (r) return r;
        return String(id);
      }
    }
    if (r) return r;
    return '暂无数据';
  };

  const [college, major, className, grade] = await Promise.all([
    resolveField(
      si.collegeName ?? si.collegeLabel ?? si.college,
      si.collegeId ?? si.college_id,
      getCollegeById,
      labelCollege
    ),
    resolveField(
      si.majorName ?? si.majorLabel ?? si.major,
      si.majorId ?? si.major_id,
      getMajorById,
      labelMajor
    ),
    resolveField(
      si.className ?? si.clazzName ?? si.classLabel ?? si.class,
      si.classId ?? si.class_id ?? si.clazzId ?? si.clazz_id,
      getClassById,
      labelClass
    ),
    resolveField(
      si.gradeName ?? si.gradeLabel ?? si.grade,
      si.gradeId ?? si.grade_id,
      getGradeById,
      labelGrade
    ),
  ]);

  return { college, major, className, grade };
}

export default {
  getCollegeById,
  getMajorById,
  getGradeById,
  getClassById,
  resolveStudentOrgLabels,
  looksLikeIdOnly,
};
