import { BASE_URL, API_PREFIX, getToken } from '@/utils/api.js';

/**
 * 编排接口：人脸核验 + 情绪识别（上传图片，返回 probeImageUrl 便于回看）
 * POST /student/emotion/verify-and-judge
 * @param {string} filePath 本地图片临时路径
 * @param {Object} [opts]
 * @param {string} [opts.device] 设备标识（query）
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

export default {
  verifyAndJudge
};
