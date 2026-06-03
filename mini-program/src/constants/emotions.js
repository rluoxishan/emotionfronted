/**
 * 情绪管理系统 — 统一情绪图标、标签、颜色定义
 * 图标图片位于 src/static/emotion/
 * 所有页面共用此配置，修改一处全局生效。
 */

const ICON_BASE = '/static/emotion';

/** 核心 8 种情绪（用户可选 + AI 常见返回） */
export const EMOTION_MAP = {
  happy:    { key: 'happy',    label: '开心', icon: `${ICON_BASE}/happy.png`,    color: '#FFC107' },
  surprise: { key: 'surprise', label: '惊喜', icon: `${ICON_BASE}/surprise.png`, color: '#E040FB' },
  sad:      { key: 'sad',      label: '难过', icon: `${ICON_BASE}/sad.png`,      color: '#5C6BC0' },
  angry:    { key: 'angry',    label: '愤怒', icon: `${ICON_BASE}/angry.png`,    color: '#EF5350' },
  calm:     { key: 'calm',     label: '平静', icon: `${ICON_BASE}/calm.png`,     color: '#66BB6A' },
  anxious:  { key: 'anxious',  label: '焦虑', icon: `${ICON_BASE}/anxious.png`,  color: '#FFB74D' },
  tired:    { key: 'tired',    label: '疲惫', icon: `${ICON_BASE}/tired.png`,    color: '#7E57C2' },
  mixed:    { key: 'mixed',    label: '混合', icon: `${ICON_BASE}/mixed.png`,    color: '#78909C' },
};

/** 无情绪时的云朵图标 */
export const CLOUD_ICON = `${ICON_BASE}/cloud.png`;

/** AI 可能额外返回的情绪 → 兜底映射 */
const FALLBACK_MAP = {
  neutral:  { label: '平静', icon: `${ICON_BASE}/calm.png` },
  fear:     { label: '恐惧', icon: `${ICON_BASE}/anxious.png` },
  disgust:  { label: '厌恶', icon: `${ICON_BASE}/mixed.png` },
};

const ZH_MAP = {
  '开心': 'happy', '惊喜': 'surprise', '难过': 'sad', '愤怒': 'angry',
  '平静': 'calm', '焦虑': 'anxious', '疲惫': 'tired', '混合': 'mixed',
  '恐惧': 'fear', '厌恶': 'disgust',
};

function normalizeKey(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return '';
  if (ZH_MAP[s]) return ZH_MAP[s];
  return s.toLowerCase();
}

/** 情绪 key/中文 → 图标图片路径 */
export function getEmotionIcon(type) {
  const key = normalizeKey(type);
  if (!key) return CLOUD_ICON;
  return EMOTION_MAP[key]?.icon || FALLBACK_MAP[key]?.icon || CLOUD_ICON;
}

/** 情绪 key/中文 → 中文标签 */
export function getEmotionZh(v) {
  const key = normalizeKey(v);
  if (!key) return '—';
  return EMOTION_MAP[key]?.label || FALLBACK_MAP[key]?.label || String(v);
}

/** 首页上传浮层圆圈选择器选项（仅 8 种用户可选情绪） */
export const MOOD_OPTIONS = Object.values(EMOTION_MAP).map((m) => ({
  label: m.label,
  value: m.key,
  icon: m.icon,
}));

/** 记录页图表元数据（8 核心 + 兜底，key → { label, color, icon, ring }） */
export const TYPE_META = {};
for (const [key, meta] of Object.entries(EMOTION_MAP)) {
  TYPE_META[key] = { label: meta.label, color: meta.color, icon: meta.icon, ring: `ring-${key}` };
}
for (const [key, meta] of Object.entries(FALLBACK_MAP)) {
  TYPE_META[key] = { label: meta.label, color: '#90a4ae', icon: meta.icon, ring: `ring-${key}` };
}
