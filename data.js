// 播客示例数据
// 字段说明：
//   id          唯一标识
//   title       播客名称
//   author      主播 / 作者（用于"作者分类"筛选）
//   category    内容分类（用于"内容分类"筛选）
//   listeners   听众热度，单位"万"，数值越大越热门
//   rating      评分（0-5）
//   episodes    已发布期数
//   avgMin      单集平均时长（分钟）
//   updated     最近更新日期
//   tags        标签，用于搜索匹配
//   desc        简介
//   cover       封面用 emoji（无外链图片，保证离线可用）

const PODCASTS = [
  {
    id: 1, title: "硅谷早知道", author: "丁教 / Vishnu", category: "科技",
    listeners: 328, rating: 4.8, episodes: 412, avgMin: 48, updated: "2026-07-08",
    tags: ["人工智能", "创业", "硅谷", "科技趋势"],
    desc: "聚焦硅谷前沿科技与创业动态，每期深度拆解一个科技热点，带你理解技术背后的商业逻辑。",
    cover: "🤖"
  },
  {
    id: 2, title: "声东击西", author: "ETW 工作室", category: "科技",
    listeners: 286, rating: 4.7, episodes: 530, avgMin: 52, updated: "2026-07-09",
    tags: ["科技", "社会", "全球视野", "深度访谈"],
    desc: "从科技视角解读全球社会变革，用声音连接东西方的思考者，适合喜欢宏大叙事的听众。",
    cover: "🌐"
  },
  {
    id: 3, title: "代码时间", author: "吴咏炜", category: "科技",
    listeners: 154, rating: 4.6, episodes: 290, avgMin: 60, updated: "2026-07-05",
    tags: ["编程", "工程师", "开源", "技术成长"],
    desc: "面向开发者的技术闲聊，聊工程实践、职业成长与开源文化，硬核但不枯燥。",
    cover: "💻"
  },
  {
    id: 4, title: "商业就是这样", author: "肖文杰", category: "商业财经",
    listeners: 263, rating: 4.6, episodes: 360, avgMin: 35, updated: "2026-07-10",
    tags: ["商业", "公司", "财经", "案例分析"],
    desc: "用通俗的语言讲清楚一家公司为什么成功或失败，把商业新闻变成你能听懂的故事。",
    cover: "📈"
  },
  {
    id: 5, title: "无人知晓", author: "孟岩", category: "商业财经",
    listeners: 198, rating: 4.9, episodes: 150, avgMin: 70, updated: "2026-07-06",
    tags: ["投资", "个人成长", "思考", "长期主义"],
    desc: "关于投资、财富与人生的慢对话，相信时间会奖励那些愿意长期思考的人。",
    cover: "🌱"
  },
  {
    id: 6, title: "知行小酒馆", author: "雨林", category: "商业财经",
    listeners: 176, rating: 4.7, episodes: 220, avgMin: 55, updated: "2026-07-07",
    tags: ["理财", "基金", "普通人", "财商"],
    desc: "陪普通人一起慢慢变富，聊基金、保险与生活里的财务决策，拒绝焦虑式理财。",
    cover: "🍷"
  },
  {
    id: 7, title: "文化有限", author: "超哥 / 兔比", category: "文化读书",
    listeners: 142, rating: 4.6, episodes: 280, avgMin: 75, updated: "2026-07-04",
    tags: ["读书", "文学", "文化", "闲聊"],
    desc: "三个普通人的读书闲聊，把书读薄、把生活聊厚，适合通勤路上慢慢听。",
    cover: "📚"
  },
  {
    id: 8, title: "跳岛 FM", author: "中信出版", category: "文化读书",
    listeners: 121, rating: 4.5, episodes: 310, avgMin: 50, updated: "2026-07-03",
    tags: ["文学", "作家", "书评", "思想"],
    desc: "与作家、译者、学者一起跳上文学孤岛，探索文字里更广阔的世界。",
    cover: "🏝️"
  },
  {
    id: 9, title: "不合时宜", author: "若含 / 王磬", category: "文化读书",
    listeners: 189, rating: 4.7, episodes: 240, avgMin: 65, updated: "2026-07-09",
    tags: ["女性", "社会", "全球化", "深度"],
    desc: "在加速时代里慢下来，聊那些不合时宜却重要的话题：身份、流动与共同记忆。",
    cover: "🕰️"
  },
  {
    id: 10, title: "日谈公园", author: "李叔 / 小伙子", category: "生活方式",
    listeners: 205, rating: 4.6, episodes: 600, avgMin: 80, updated: "2026-07-08",
    tags: ["生活", "趣事", "故事", "轻松"],
    desc: "一群有趣的人聊有趣的事，从旅行到美食，从江湖到市井，听完心情会很好。",
    cover: "🌳"
  },
  {
    id: 11, title: "别的电台", author: "相征 / 飞飞", category: "生活方式",
    listeners: 98, rating: 4.4, episodes: 190, avgMin: 60, updated: "2026-07-02",
    tags: ["音乐", "生活", "态度", "闲谈"],
    desc: "用音乐和态度对抗无聊，聊聊城市、潮流和那些值得认真对待的小事。",
    cover: "🎧"
  },
  {
    id: 12, title: "Nice Try", author: "Cécilia / 大白", category: "生活方式",
    listeners: 76, rating: 4.3, episodes: 130, avgMin: 45, updated: "2026-06-30",
    tags: ["生活方式", "自我提升", "职场", "英語"],
    desc: "两个在外生活的年轻人，认真聊怎么把日子过得稍微好一点。",
    cover: "🌿"
  },
  {
    id: 13, title: "杯弓舌瘾", author: "丁教 / 李缤", category: "教育学习",
    listeners: 88, rating: 4.6, episodes: 160, avgMin: 70, updated: "2026-07-01",
    tags: ["科普", "硬核", "知识", "认知"],
    desc: "把难懂的硬核知识讲成上头的故事，适合好奇心过剩、爱较真的听众。",
    cover: "🔬"
  },
  {
    id: 14, title: "有点上瘾", author: "周玄毅", category: "教育学习",
    listeners: 112, rating: 4.5, episodes: 140, avgMin: 55, updated: "2026-07-06",
    tags: ["思维", "哲学", "辩论", "认知"],
    desc: "用辩论的视角拆解日常困惑，训练你的大脑不被情绪带节奏。",
    cover: "🧠"
  },
  {
    id: 15, title: "翻转电台", author: "李厚辰", category: "教育学习",
    listeners: 134, rating: 4.7, episodes: 260, avgMin: 90, updated: "2026-07-05",
    tags: ["哲学", "政治", "反思", "深度"],
    desc: "严肃但真诚的公共讨论，鼓励你离开舒适区，重新思考那些理所当然的事。",
    cover: "🎙️"
  },
  {
    id: 16, title: "历史剥壳", author: "张明扬", category: "历史人文",
    listeners: 167, rating: 4.7, episodes: 200, avgMin: 58, updated: "2026-07-07",
    tags: ["历史", "人物", "故事", "通俗"],
    desc: "剥开正史的硬壳，还原有温度的历史人物与瞬间，历史也可以很好听。",
    cover: "📜"
  },
  {
    id: 17, title: "忽左忽右", author: "程衍樑", category: "历史人文",
    listeners: 221, rating: 4.8, episodes: 420, avgMin: 62, updated: "2026-07-09",
    tags: ["历史", "文化", "访谈", "知识分子"],
    desc: "邀请各路学者聊历史、文化与当下，信息密度高，是很多人的通勤标配。",
    cover: "🔭"
  },
  {
    id: 18, title: "故事FM", author: "寇爱哲", category: "历史人文",
    listeners: 243, rating: 4.8, episodes: 480, avgMin: 38, updated: "2026-07-08",
    tags: ["真实故事", "口述", "情感", "人生"],
    desc: "用别人的故事，理解自己的生活。每一期都是一个普通人亲口讲述的真实人生。",
    cover: "🎬"
  },
  {
    id: 19, title: "此刻 Moment", author: "李松蔚", category: "健康心理",
    listeners: 158, rating: 4.7, episodes: 180, avgMin: 40, updated: "2026-07-06",
    tags: ["心理", "关系", "情绪", "咨询"],
    desc: "心理咨询师陪你聊关系、情绪与自我，在不确定里找到安放自己的方式。",
    cover: "💗"
  },
  {
    id: 20, title: "得意忘形", author: "张潇雨", category: "健康心理",
    listeners: 181, rating: 4.8, episodes: 210, avgMin: 85, updated: "2026-07-04",
    tags: ["自我", "成长", "思维", "生活"],
    desc: "关于自我成长的长期主义对话，鼓励你忠于内心，把人生过成自己想要的样子。",
    cover: "🌟"
  },
  {
    id: 21, title: "随机波动", author: "傅适野 / 张之琪", category: "健康心理",
    listeners: 139, rating: 4.6, episodes: 230, avgMin: 60, updated: "2026-07-10",
    tags: ["女性", "社会", "文化", "聊天"],
    desc: "三个媒体人聊性别、文化与当下生活，敏锐、真诚，也很好笑。",
    cover: "🌊"
  },
  {
    id: 22, title: "不在场", author: "相征 / 大伟", category: "艺术音乐",
    listeners: 84, rating: 4.4, episodes: 150, avgMin: 75, updated: "2026-06-29",
    tags: ["音乐", "现场", "乐评", "文化"],
    desc: "聊音乐现场与唱片文化，把耳朵打开，听见那些不在场却真实发生的声音。",
    cover: "🎸"
  },
  {
    id: 23, title: "电影不无聊", author: "卓别林 / 阿萌", category: "艺术音乐",
    listeners: 117, rating: 4.5, episodes: 270, avgMin: 65, updated: "2026-07-07",
    tags: ["电影", "影评", "娱乐", "聊天"],
    desc: "认真聊电影，但不端着。从爆款到冷门，陪你挑一部今晚想看的片子。",
    cover: "🎞️"
  },
  {
    id: 24, title: "设计现场", author: "李敦 / 梁晨", category: "艺术音乐",
    listeners: 69, rating: 4.3, episodes: 120, avgMin: 50, updated: "2026-06-28",
    tags: ["设计", "建筑", "审美", "行业"],
    desc: "设计师之间的行业对谈，聊审美、方法与作品背后的取舍，适合创意工作者。",
    cover: "🎨"
  },
  {
    id: 25, title: "科技乱炖", author: "吴咏炜", category: "科技",
    listeners: 73, rating: 4.2, episodes: 95, avgMin: 40, updated: "2026-06-27",
    tags: ["科技", "八卦", "数码", "轻松"],
    desc: "科技圈的新鲜事与冷知识，炖得又香又乱，适合饭点或摸鱼时听。",
    cover: "🍲"
  },
  {
    id: 26, title: "估值自由", author: "孟岩", category: "商业财经",
    listeners: 91, rating: 4.5, episodes: 110, avgMin: 45, updated: "2026-07-03",
    tags: ["投资", "估值", "认知", "理财"],
    desc: "从估值角度理解公司与资产，把复杂的金融概念讲成人话。",
    cover: "💰"
  },
  {
    id: 27, title: "夜航船", author: "张明扬", category: "历史人文",
    listeners: 64, rating: 4.4, episodes: 90, avgMin: 55, updated: "2026-06-26",
    tags: ["历史", "掌故", "文人", "趣味"],
    desc: "夜深人静时的历史掌故小谈，像坐在船舱里听老先生讲古。",
    cover: "⛵"
  },
  {
    id: 28, title: "身体使用手册", author: "李松蔚", category: "健康心理",
    listeners: 102, rating: 4.5, episodes: 130, avgMin: 35, updated: "2026-07-05",
    tags: ["健康", "身体", "习惯", "科普"],
    desc: "从身体出发照顾自己，聊睡眠、运动与日常习惯，把健康落到实处。",
    cover: "🏃"
  }
];
