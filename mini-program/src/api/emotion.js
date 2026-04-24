import { BASE_URL, API_PREFIX, getToken, get, getUserInfo } from '@/utils/api.js';
import { getUserProfile } from '@/api/auth.js';

/**
 * 编排接口：人脸核验 + 情绪识别（上传图片，返回 probeImageUrl 便于回看）
 * POST /student/emotion/verify-and-judge
 * @param {string} filePath 本地图片临时路径
 * @param {Object} [opts]
 * @param {string} [opts.device] 设备标识（query）
 * @param {string} [opts.selfEmotionType] 自评情绪类型（可选）
 * @param {string|number} [opts.selfEmotionScore] 自评情绪分（可选）
 * @param {string} [opts.emotionDesc] 情绪描述（可选）
 * @param {string} [opts.suggestion] 建议/想法（可选）
 * @returns {Promise<any>} 后端 R<VO>
 */
export function verifyAndJudge(filePath, opts = {}) {
  const token = getToken();
  const q = [];
  if (opts.device) q.push(`device=${encodeURIComponent(String(opts.device))}`);
  const url = `${BASE_URL}${API_PREFIX}/student/emotion/verify-and-judge${q.length ? `?${q.join('&')}` : ''}`;

  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url,
      filePath,
      name: 'file',
      formData: {
        ...(opts.selfEmotionType ? { selfEmotionType: String(opts.selfEmotionType) } : {}),
        ...(opts.selfEmotionScore !== undefined && opts.selfEmotionScore !== null && opts.selfEmotionScore !== ''
          ? { selfEmotionScore: String(opts.selfEmotionScore) }
          : {}),
        ...(opts.emotionDesc ? { emotionDesc: String(opts.emotionDesc) } : {}),
        ...(opts.suggestion ? { suggestion: String(opts.suggestion) } : {}),
      },
      header: {
        'Authorization': token ? `Bearer ${token}` : ''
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

/**
 * 与 pig-ui 管理端一致：按用户分页查询情绪识别记录
 * GET /admin/record/emotion/user/{userId}/page?current=&size=
 * @param {{ current?: number, size?: number, userId?: string|number }} params
 * @returns {Promise<{ code?: number, data?: { records: any[], total: number, current?: number, size?: number } }>}
 */
export async function fetchMyEmotionRecordPage(params = {}) {
  const { current = 1, size = 10, userId: explicitId } = params;
  let userId = explicitId;
  if (userId == null || userId === '') {
    const u = getUserInfo();
    if (u) {
      userId = u.userId ?? u.id;
    }
  }
  if (userId == null || userId === '') {
    try {
      const res = await getUserProfile();
      if (res && (res.code === 0 || res.code === 200)) {
        const d = res.data || res;
        const b = d.base || d;
        userId = b.userId ?? b.id ?? b.sysUserId;
      }
    } catch (e) {
      // ignore
    }
  }
  if (userId == null || userId === '') {
    return Promise.reject({ code: 1, msg: '未获取到用户编号，请重新登录' });
  }
  return get(
    `/record/emotion/user/${encodeURIComponent(String(userId))}/page`,
    { current, size }
  );
}

/**
 * 单条情绪记录里「识别/探测图」地址兼容。
 * 管理端/库表常用 judgeImageUrl；部分链路（如 verify-and-judge 回包）会叫 probeImageUrl。
 * 若后端返回相对路径，小程序 <image> 需补全为可访问的绝对地址。
 * @param {Record<string, any>|null|undefined} row
 * @returns {string}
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
  verifyAndJudge,
  fetchMyEmotionRecordPage,
  resolveEmotionRecordImageUrl
};
