import { BASE_URL, getToken, get, post, LLM_REQUEST_TIMEOUT_MS } from '@/utils/api.js';

/**
 * 拼接 multipart 上传 URL（网关去掉前缀后映射到 `/emotion/**`，客户端须带 `/student`）
 * @param {Object} [opts]
 * @param {string} [opts.device] query
 * @param {string|number} [opts.faceVerifyRecordId] query（AI 识别步骤必填，来自刷脸接口返回）
 */
function buildStudentEmotionUploadUrl(pathAfterStudentEmotion, opts = {}) {
  const q = [];
  if (opts.device) q.push(`device=${encodeURIComponent(String(opts.device))}`);
  if (opts.faceVerifyRecordId != null && opts.faceVerifyRecordId !== '') {
    q.push(`faceVerifyRecordId=${encodeURIComponent(String(opts.faceVerifyRecordId))}`);
  }
  const suffix = q.length ? `?${q.join('&')}` : '';
  return `${BASE_URL}/student/emotion/${pathAfterStudentEmotion}${suffix}`;
}

function uploadEmotionMultipart(url, filePath, formData = {}) {
  const token = getToken();
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url,
      filePath,
      name: 'file',
      formData,
      timeout: LLM_REQUEST_TIMEOUT_MS,
      header: {
        Authorization: token ? `Bearer ${token}` : ''
      },
      success: (res) => {
        try {
          const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
          if (res.statusCode === 200) resolve(data);
          else reject(data || { msg: `请求失败：${res.statusCode}` });
        } catch (e) {
          reject({ msg: '解析响应失败', raw: res.data });
        }
      },
      fail: (err) => reject(err)
    });
  });
}

/** multipart：刷脸核验主路径 POST `/emotion/face/verify` */
export function uploadFaceVerify(filePath, opts = {}) {
  const url = buildStudentEmotionUploadUrl('face/verify', opts);
  return uploadEmotionMultipart(url, filePath);
}

/**
 * multipart：POST `/emotion/ai-judge` 的图片识别流程。
 * 后端通常要求携带刷脸产生的 **faceVerifyRecordId**（与 JSON 手工落库同路径，靠 Content-Type 区分）。
 */
export function uploadAiJudgeMultipart(filePath, opts = {}) {
  const url = buildStudentEmotionUploadUrl('ai-judge', opts);
  const fd = {};
  if (opts.faceVerifyRecordId != null && opts.faceVerifyRecordId !== '') {
    fd.faceVerifyRecordId = String(opts.faceVerifyRecordId);
  }
  return uploadEmotionMultipart(url, filePath, fd);
}

/**
 * 从刷脸接口 R 数据里解析人脸核验记录 ID，供第二步 AI 上传使用。
 */
export function extractFaceVerifyRecordId(faceRaw) {
  if (faceRaw == null) return undefined;
  const root = faceRaw.data !== undefined ? faceRaw.data : faceRaw;
  const fv = root.faceVerify ?? root.faceVerifyVO ?? root;
  const candidates = [
    fv.faceVerifyRecordId,
    fv.faceRecordId,
    root.faceVerifyRecordId,
    root.faceRecordId,
    fv.recordId,
    root.recordId,
    fv.id,
    root.id
  ];
  for (const v of candidates) {
    if (v != null && v !== '') return v;
  }
  return undefined;
}

/**
 * JSON：新增人脸识别记录 POST `/emotion/face-record`
 * @param {Record<string, any>} body FaceRecognitionRecord
 */
export function createFaceRecognitionRecord(body) {
  return post('/student/emotion/face-record', body);
}

/**
 * JSON：新增 AI 情绪评估记录 POST `/emotion/ai-judge`
 * @param {Record<string, any>} body EmotionAiJudge
 */
export function createEmotionAiJudgeRecord(body) {
  return post('/student/emotion/ai-judge', body, {}, undefined, LLM_REQUEST_TIMEOUT_MS);
}

/**
 * JSON：新增学生情绪自评 POST `/emotion/self-assessment`
 * @param {Record<string, any>} body EmotionSelfAssessment
 */
export function createEmotionSelfAssessmentRecord(body) {
  return post('/student/emotion/self-assessment', body);
}

/**
 * 合并 multipart：POST `/emotion/verify-and-judge`（Swagger：一次调用人脸核验 + 情绪识别并落库）。
 * formData 可带自评字段（若后端支持在同一次请求里写入）。
 */
export function uploadVerifyAndJudgeMerged(filePath, opts = {}) {
  const url = buildStudentEmotionUploadUrl('verify-and-judge', opts);
  const fd = {};
  if (opts.selfEmotionType) fd.selfEmotionType = String(opts.selfEmotionType);
  if (opts.selfEmotionScore !== undefined && opts.selfEmotionScore !== null && opts.selfEmotionScore !== '') {
    fd.selfEmotionScore = String(opts.selfEmotionScore);
  }
  if (opts.emotionDesc) fd.emotionDesc = String(opts.emotionDesc);
  if (opts.suggestion) fd.suggestion = String(opts.suggestion);
  return uploadEmotionMultipart(url, filePath, fd);
}

/**
 * 两步备选：先 face/verify，再带 faceVerifyRecordId 调 ai-judge（旧编排；后端未提供合并接口时使用）。
 */
export async function verifyAndJudgeTwoStep(filePath, opts = {}) {
  const faceRaw = await uploadFaceVerify(filePath, opts);
  const faceOk = faceRaw && (faceRaw.code === 0 || faceRaw.code === 200);
  const faceInner = faceRaw?.data !== undefined ? faceRaw.data : faceRaw;

  if (!faceOk) {
    return {
      code: faceRaw?.code ?? 1,
      msg: faceRaw?.msg,
      data: {
        faceVerify: faceInner?.faceVerify ?? faceInner,
        emotionJudge: null,
        _face: faceInner,
        _ai: null
      }
    };
  }

  const faceVerifyRecordId = extractFaceVerifyRecordId(faceRaw);
  if (faceVerifyRecordId == null || faceVerifyRecordId === '') {
    return {
      code: 1,
      msg: '刷脸成功但未返回 faceVerifyRecordId，无法发起 AI 识别',
      data: {
        faceVerify: faceInner?.faceVerify ?? faceInner,
        emotionJudge: null,
        _face: faceInner,
        _ai: null
      }
    };
  }

  const aiRaw = await uploadAiJudgeMultipart(filePath, {
    ...opts,
    faceVerifyRecordId
  });
  const aiOk = aiRaw && (aiRaw.code === 0 || aiRaw.code === 200);
  const aiInner = aiRaw?.data !== undefined ? aiRaw.data : aiRaw;

  return {
    code: aiOk ? (aiRaw.code ?? faceRaw.code ?? 0) : (aiRaw?.code ?? 1),
    msg: aiRaw?.msg ?? faceRaw?.msg,
    data: {
      faceVerify: faceInner?.faceVerify ?? faceInner,
      emotionJudge: aiInner?.emotionJudge ?? aiInner,
      _face: faceInner,
      _ai: aiInner
    }
  };
}

/**
 * 首页拍照：默认走 **合并接口** `verify-and-judge`；与 Swagger「一次调用：人脸核验+情绪识别（自动落库）」一致。
 * @param {Object} [opts] selfEmotionType、selfEmotionScore、emotionDesc、suggestion、device
 */
export async function verifyAndJudge(filePath, opts = {}) {
  const merged = await uploadVerifyAndJudgeMerged(filePath, opts);
  const inner = merged?.data !== undefined ? merged.data : merged;
  return {
    code: merged?.code ?? 1,
    msg: merged?.msg,
    data: {
      faceVerify: inner?.faceVerify ?? inner,
      emotionJudge: inner?.emotionJudge ?? inner,
      _merged: inner
    }
  };
}

/**
 * 从 verify-and-judge / 两步编排返回里解析人脸核验记录 ID（供自评关联等）。
 */
export function extractFaceVerifyRecordIdFromEmotionFlow(resultData) {
  if (!resultData || typeof resultData !== 'object') return undefined;
  const merged = resultData._merged ?? resultData;
  return extractFaceVerifyRecordId({ data: merged });
}

/**
 * 从编排或 AI 返回里尽量取出 emotion_ai_judge 主键，供自评关联。
 * 合并接口字段名因版本可能挂在 emotionJudge / VO / 根级，这里多路径兼容。
 */
export function extractAiJudgeId(resultData) {
  if (!resultData || typeof resultData !== 'object') return undefined;
  const merged = resultData._merged;
  const ej =
    merged?.emotionJudge ??
    merged?.emotionJudgeVO ??
    merged?.emotionJudgeResult ??
    resultData._ai ??
    resultData.emotionJudge ??
    resultData.emotionJudgeVO ??
    resultData;

  const candidates = [
    merged?.aiJudgeId,
    merged?.emotionAiJudgeId,
    ej?.id,
    ej?.aiJudgeId,
    ej?.emotionAiJudgeId,
    ej?.emotionAiJudge?.id,
    ej?.recordId,
    resultData.emotionJudge?.id,
    merged?.emotionJudge?.id
  ];
  for (const v of candidates) {
    if (v != null && v !== '') return v;
  }
  return undefined;
}

/**
 * 从 verify-and-judge / 两步编排返回中取出 AI 情绪类型与强度（多路径，与分页列表 `me/emotion` 常见字段对齐）。
 * 避免只读 `emotionJudge.emotionType` 时后端把结果放在 `aiEvaluateResult` / `aiEmotionType` 导致前端误显示默认「平静」。
 * @returns {{ type: string, intensity: number|string|null }}
 */
export function pickAiEmotionFromVerifyJudgeData(resultData) {
  if (!resultData || typeof resultData !== 'object') {
    return { type: '', intensity: null };
  }
  const merged = resultData._merged ?? {};
  const ej =
    resultData.emotionJudge ??
    merged.emotionJudge ??
    merged.emotionJudgeVO ??
    merged.emotionJudgeResult;

  const ar =
    (ej && typeof ej === 'object' ? ej.aiEvaluateResult : null) ??
    merged.aiEvaluateResult ??
    resultData.aiEvaluateResult;

  const rawType =
    (ar && ar.emotionType != null ? ar.emotionType : null) ??
    (ej && ej.aiEmotionType != null ? ej.aiEmotionType : null) ??
    (ej && ej.emotionType != null ? ej.emotionType : null) ??
    merged.aiEmotionType ??
    merged.emotionType ??
    '';

  const type =
    rawType != null && String(rawType).trim() !== ''
      ? String(rawType).trim().toLowerCase()
      : '';

  const rawInt =
    (ej && ej.emotionIntensity != null ? ej.emotionIntensity : null) ??
    (ej && ej.aiEmotionScore != null ? ej.aiEmotionScore : null) ??
    (ej && ej.emotionScore != null ? ej.emotionScore : null) ??
    (ar && ar.score != null ? ar.score : null) ??
    (ar && ar.emotionIntensity != null ? ar.emotionIntensity : null) ??
    merged.emotionIntensity ??
    merged.aiEmotionScore ??
    null;

  return { type, intensity: rawInt };
}

/**
 * GET `/student/emotion/single/suggest` — 只读已保存单次综合建议（查库 JSON，不调大模型）
 * Query：`judgeId` 可选，对应 `emotion_ai_judge.id`；不传则与生成接口锚点规则一致。
 */
export function getEmotionSingleSuggest(judgeId) {
  const url = '/student/emotion/single/suggest';
  const q = {};
  const n = judgeId != null && judgeId !== '' ? Number(judgeId) : NaN;
  if (Number.isFinite(n) && n > 0) {
    q.judgeId = n;
  }
  return get(url, q);
}

/**
 * POST `/student/emotion/single/suggest` — 单次识别后综合建议（不落库，DeepSeek）
 * Query：`judgeId` 可选；不传则当前用户最新一条有效识别。
 * @param {number|string|undefined|null} judgeId
 */
export function fetchEmotionSingleSuggest(judgeId) {
  const base = '/student/emotion/single/suggest';
  const n = judgeId != null && judgeId !== '' ? Number(judgeId) : NaN;
  const url =
    Number.isFinite(n) && n > 0 ? `${base}?judgeId=${encodeURIComponent(n)}` : base;
  return post(url, {}, {}, undefined, LLM_REQUEST_TIMEOUT_MS);
}

/**
 * 是否应提交自评 JSON：合并接口成功、刷脸通过、或 AI 情绪已成功（字段兼容）
 */
export function shouldSubmitSelfAssessment(resultData, rOk) {
  if (!resultData || typeof resultData !== 'object') return !!rOk;
  const merged = resultData._merged ?? {};
  const fv = resultData.faceVerify ?? merged.faceVerify ?? merged.faceVerifyVO;
  const ej = resultData.emotionJudge ?? merged.emotionJudge ?? merged.emotionJudgeVO;

  const facePassed =
    fv?.passed === true ||
    fv?.passed === 'true' ||
    fv?.success === true ||
    merged?.facePassed === true;

  const emotionOk = ej?.success === true || ej?.success === 'true';

  return !!(rOk || facePassed || emotionOk);
}

/**
 * 本人情绪识别分页（pig-student-biz）
 * GET `/student/record/me/emotion/page`
 * Query：`current`、`size`；可选 `aiEmotionType`、`phone`、`startTime`、`endTime`（与 Swagger 一致；用户由 Token 确定）
 */
export async function fetchMyEmotionRecordPage(params = {}) {
  const {
    current = 1,
    size = 10,
    aiEmotionType,
    phone,
    startTime,
    endTime,
  } = params;
  const q = { current, size };
  if (aiEmotionType != null && String(aiEmotionType).trim() !== '') {
    q.aiEmotionType = String(aiEmotionType).trim();
  }
  if (phone != null && String(phone).trim() !== '') {
    q.phone = String(phone).trim();
  }
  if (startTime) q.startTime = startTime;
  if (endTime) q.endTime = endTime;
  return get('/student/record/me/emotion/page', q);
}

/**
 * 本人情绪自评分页（emotion_self_assessment）
 * GET `/student/record/me/self-assessment/page`
 * Query：current、size；可选 selfEmotionType；startTime/endTime（yyyy-MM-dd HH:mm:ss）
 */
export function fetchMySelfAssessmentPage(params = {}) {
  const {
    current = 1,
    size = 10,
    selfEmotionType,
    startTime,
    endTime,
  } = params;
  const q = { current, size };
  if (selfEmotionType != null && String(selfEmotionType).trim() !== '') {
    q.selfEmotionType = selfEmotionType;
  }
  if (startTime) q.startTime = startTime;
  if (endTime) q.endTime = endTime;
  return get('/student/record/me/self-assessment/page', q);
}

/**
 * 单条情绪记录里「识别/探测图」地址兼容。
 */
export function resolveEmotionRecordImageUrl(row) {
  if (!row || typeof row !== 'object') return '';
  const raw =
    row.judgeImageUrl ||
    row.probeImageUrl ||
    row.judgeImage ||
    row.imageUrl ||
    row.faceImageUrl ||
    row.judge_image_url ||
    row.probe_image_url;
  if (raw == null || String(raw).trim() === '') return '';
  const s = String(raw).trim();
  if (s.startsWith('//')) {
    return 'https:' + s;
  }
  if (/^https?:\/\//i.test(s)) {
    return s;
  }
  const base = String(BASE_URL).replace(/\/$/, '');
  return s.startsWith('/') ? base + s : base + '/' + s;
}

export default {
  uploadFaceVerify,
  uploadAiJudgeMultipart,
  uploadVerifyAndJudgeMerged,
  verifyAndJudgeTwoStep,
  createFaceRecognitionRecord,
  createEmotionAiJudgeRecord,
  createEmotionSelfAssessmentRecord,
  verifyAndJudge,
  extractFaceVerifyRecordId,
  extractFaceVerifyRecordIdFromEmotionFlow,
  extractAiJudgeId,
  getEmotionSingleSuggest,
  fetchEmotionSingleSuggest,
  shouldSubmitSelfAssessment,
  fetchMyEmotionRecordPage,
  fetchMySelfAssessmentPage,
  resolveEmotionRecordImageUrl
};
