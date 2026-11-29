/**
 * 游戏清单 —— 唯一数据源
 *
 * 新增一个游戏：
 *   1. 建目录 src/pages/games/play/<slug>/ ，入口放 index.html
 *   2. 在下方数组追加一条 { slug, name, description }
 */

export interface GameEntry {
    /** 目录名，必须与 src/pages/games/play/<slug>/ 一致 */
    slug: string;
    /** 展示用游戏名 */
    name: string;
    /** 一句话描述 */
    description: string;
}

export const games: GameEntry[] = [
    {
        slug: 'snake',
        name: '贪吃蛇',
        description: '方向键控制，吃到食物变长，撞墙或撞自己结束。',
    },
    {
        slug: '2048',
        name: '2048',
        description: '滑动合并相同数字，目标是拼出 2048 方块。',
    },
    {
        slug: 'tetris',
        name: '俄罗斯方块',
        description: '旋转下落方块填满整行消除，速度随分数递增。',
    },
    {
        slug: 's',
        name: '扫雷',
        description: '扫雷游戏',
    },
    {
        slug: 'shudo',
        name: '数独',
        description: '数独游戏',
    },
    {
        slug: 'Tic-Tac-Toe',
        name: '井字棋',
        description: '井字棋游戏',
    },
    {
        slug: 'wuziqi',
        name: '五子棋',
        description: '五子棋游戏',
    },
    {
        slug: 'break',
        name: '打砖块',
        description: '打砖块游戏',
    },
    {
        slug: 'sort',
        name: '排序',
        description: '排序算法可视化',
    },
    {
        slug: 'mbti',
        name: 'MBTI 性格测试',
        description: 'MBTI 性格测试',
    },
    {
        slug: 'piano',
        name: '网页钢琴',
        description: '网页钢琴',
    },
    {
        slug: 'markdown-previewer',
        name: '在线markdown预览器',
        description: '在线markdown预览器',
    },
    {
        slug: 'physics-vt',
        name: '物理运动学计算器',
        description: '物理运动学计算器',
    },
    {
        slug: 'watermelon',
        name: '合成大西瓜',
        description: '合成大西瓜小游戏',
    },
    {
        slug: '3d-t',
        name: '3D塔防小游戏',
        description: '3D塔防小游戏',
    },
    {
        slug: 'normal-day',
        name: '平常的一天',
        description: '平常的一天小游戏',
    },
    {
        slug: 'class-sleep',
        name: '上课摸鱼模拟器',
        description: '上课摸鱼模拟器',
    },
    {
        slug: 'color',
        name: '调色盘',
        description: '调色盘',
    },
    {
        slug: 'calculator',
        name: '计算器',
        description: '计算器',
    },




];

/** 统一生成游戏访问路径 */
export const gamePath = (slug: string): string => `/games/play/${slug}/`;