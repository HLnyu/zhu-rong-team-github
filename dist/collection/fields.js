export const photoLimits = { contact: 1, news: 5 };
export const maxPhotoBytes = 3 * 1024 * 1024;

export const contactFields = [
  { key: 'name', label: '姓名', max: 80, required: true },
  { key: 'degree', label: '学位', max: 120, required: true, placeholder: '例如 硕士、博士' },
  { key: 'cohort', label: '年级', max: 120, wide: true, placeholder: '例如 2019级硕士、2021级博士' },
  { key: 'joined', label: '进入团队时间', type: 'month', help: '填最早一次进入团队的年月。' },
  { key: 'left', label: '离开团队时间', type: 'month', help: '填最晚一次离开团队的年月。未离开可留空。' },
  { key: 'advisor', label: '导师姓名', max: 80 },
  { key: 'coAdvisor', label: '副导师姓名', max: 120, placeholder: '没有可留空，多位用顿号分隔' },
  { key: 'education', label: '教育经历', type: 'textarea', max: 3000, wide: true,
    placeholder: '每行一段：起止年月、学校、专业、学位' },
  { key: 'employer', label: '现工作单位', max: 160 },
  { key: 'position', label: '现任职务', max: 120 },
  { key: 'experience', label: '工作经历', type: 'textarea', max: 3000, wide: true,
    placeholder: '每行一段：起止年月、单位、岗位' },
  { key: 'homepage', label: '个人主页', type: 'url', max: 500, wide: true, placeholder: 'https://…' },
  { key: 'bio', label: '个人简介', type: 'textarea', max: 1000, wide: true },
  { key: 'phone', label: '电话', type: 'tel', max: 50 },
  { key: 'email', label: '邮箱', type: 'email', max: 160 },
  { key: 'wechat', label: '微信号', max: 100 }
];

export const contactGroups = [
  ['基本信息与团队经历', contactFields.slice(0, 8)],
  ['现职与个人资料', contactFields.slice(8, 13)],
  ['联系方式（内部使用）', contactFields.slice(13)]
];

export const newsFields = [
  { key: 'title', label: '新闻标题', max: 120, wide: true },
  { key: 'date', label: '活动日期', type: 'date' },
  { key: 'organizer', label: '主办方', max: 160 },
  { key: 'summary', label: '新闻摘要', type: 'textarea', max: 400, wide: true },
  { key: 'body', label: '新闻正文', type: 'textarea', max: 10000, wide: true }
];

export const forms = {
  contact: {
    title: '团队通讯录收集表',
    description: '请填写团队经历、个人资料和联系方式，可上传一张本人近照。',
    photoLabel: '本人近照',
    consent: '我同意团队为内部通讯录管理使用本次提交的资料。'
  },
  news: {
    title: '团队新闻投稿',
    description: '填写活动信息并上传照片。只有管理员批准后的内容会出现在官网「新闻动态」。',
    photoLabel: '现场照片或海报',
    consent: '我确认有权提交这些文字和图片，并同意团队审核后在官网公开。'
  }
};
