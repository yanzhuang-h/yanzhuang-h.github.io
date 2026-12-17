'use strict';

const titles = require('./catalogue-titles.cjs');
const { projects } = require('./featured-projects.json');

// Older notes begin with exercise lists, console transcripts or chapter headings.
// Keep the original text intact and describe the contents in the link preview.
const summaries = {
  '84e116002afa105a': '从给自己的名字买下一个域名开始，记下重新搭建个人网站的来由。',
  '31824': '写完一篇 Kaggle 笔记，博客却发不出去了。记录排查 Hexo 部署目录和 GitHub 端口的过程。',
  '26966': '初识 Kaggle，了解竞赛规则、参赛者背景和排名，看看怎样开始第一场比赛。',
  '55839': '开始用 Python 做数据分析之前，先认识常用的库和编程工具。',
  '55017': '从 Python 解释器到 Jupyter Notebook，练习 IPython 补全、自省和运行脚本。',
  '22313': '用元组和列表组织数据，练习排序、切片、函数与文件读写。',
  '43527': '从创建 ndarray 开始，理解 NumPy 数组运算、切片与布尔索引。',
  '44184': '认识 Series 和 DataFrame，练习重新索引、选取和过滤表格数据。',
  '6053': '用 pandas 读写表格，分块处理文本文件，了解 JSON、HDF5 和 Excel 格式。',
  '56643': '从数组的存储方式出发，练习二分查找和移除元素。',
  '40695': '三道数组练习，分别求有序数组的平方、寻找最短子数组和生成螺旋矩阵。',
  '15298': '从移除链表元素到自己设计链表，再尝试反转链表。',
  '29078': '用草图拆解相邻节点的交换，再看怎样删除倒数第 N 个节点、判断相交和寻找环的入口。',
  '33477': '通过字母异位词、数组交集、快乐数和两数之和练习哈希表。',
  '7501': '从四数相加和赎金信出发，继续练习三数之和与四数之和。',
  '63918': '从逐个字符反转到翻转单词顺序，练习数字替换和字符串右旋。',
};

// Covers use the same catalogue labels and artwork as the visible pages.
// All artwork names are local, relative to content/img.
const pages = {
  '': ['home', '文字与作品', '春和景明，波澜不惊', 'kite-lake-small', '呼庄严的个人网站。写下学习和生活里的事，用文字把创作连在一起。'],
  'about/': ['about', '关于我', '呼庄严', 'paper-door', '这里记录着一些我的事情，真诚地、热情地、温和地、严肃地、活泼地。'],
  'language/': ['language', '目录', '文字', 'bookmark', '呼庄严的随笔与学习笔记，按体裁、主题与年份查阅。'],
  'language/essays/': ['essays', '文字', '随笔', 'paper-door', '收录写给自己的随笔，也留下一些最初的手稿。'],
  'language/notes/': ['notes', '文字', '笔记', 'bookmark', '算法、数据分析与建站过程中留下的学习笔记。'],
  'works/': ['works', '目录', '作品', 'berries-sm', '从研究、代码到视频和个人网站，翻看呼庄严的作品。'],
  'works/at/': ['at', '视频  /  正序解说', '探险活宝', 'at/s01e01-sm', '', 'Adventure Time'],
  'guestbook/': ['guestbook', '来信', '访客簿', 'kite-lake-small', '寄一张明信片，看看最近有哪些地方的读者来过。'],
  'resume/': ['resume', '关于我', '个人简历', 'paper-door', '呼庄严的实习、项目与研究经历。'],
  'evolution/': ['evolution', '网站沿革', '达尔文', 'kite-lake-small', '翻看窄门历次改版的样子，试着把一座山折起来。'],
  'subscribe/': ['subscribe', '来信', '订阅近况', 'bookmark', '用邮件或 RSS 订阅呼庄严的文字与作品。'],
  'manuscripts/my-personal-website/': ['manuscript', '手稿  /  2026.11.11', '我的个人网站', 'paper-door', '《我的个人网站》最初的手稿。'],
};

function cardFor(key, title) {
  if (pages[key]) {
    const [id, section, heading, art, description, subtitle] = pages[key];
    return { id, section, heading, art, description, subtitle };
  }
  const project = projects.find(p => key === 'works/' + p.id + '/');
  if (project) {
    const { id, kind, art, name, description } = project;
    return { id, section: '作品  /  ' + kind, heading: project.title, subtitle: name, description,
      art: art === 'lake' ? 'kite-lake-small' : art + '-sm' };
  }
  const post = key.match(/^posts\/([\w-]+)\.html$/);
  if (post && !['16107', '63534'].includes(post[1])) {
    const [heading, series] = titles[key] || [title];
    const essay = post[1] === '84e116002afa105a';
    return { id: 'post-' + post[1], section: series || (essay ? '随笔' : titles[key] ? '笔记' : '文字'),
      heading, art: essay ? 'kite-lake-small' : 'bookmark',
      description: summaries[post[1]] };
  }
}

module.exports = { cardFor };
