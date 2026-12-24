# 胖胖点灯

[![标题画面：皱着眉的胖胖坐在灯塔前](docs/title.jpg)](https://punpun.punpunmaau.com/)

**[打开就能玩 →](https://punpun.punpunmaau.com/)**

一款在浏览器里玩的 3D 开放海岛冒险。昨晚一阵大风，灯塔灭了。你扮演胖胖猫，先找回五罐月光罐头点亮灯塔，再张开一块桌布飞向远海，点亮另外五座灯，把迷路的云鲸领回家。

也有[单文件的 Windows 版](https://punpun.punpunmaau.com/download/PunpunLighthouse.exe)；手机和 Mac 可以把网页装成应用，断网也能玩。

## 体重就是能力

| | 怎么变 | 擅长 |
| :-- | :-- | :-- |
| **苗条** | 用一次猫砂盆 | 跳得最高，走路轻，海鸥听不见 |
| **圆润** | 吃一份冻干 | 介于两者之间 |
| **巨胖** | 再吃一份 | 大风吹不动，压得下石板，坐得碎木桶，弹得更高，还能漂在海上 |

每座岛都要想清楚：这回该胖还是该瘦？

| 黄昏的猫爪湾 | 灯塔重新亮起来 |
| :-- | :-- |
| ![戴草帽的胖胖和叼着罐头的海鸥](docs/bay.jpg) | ![夜里亮着灯的灯塔](docs/ending.jpg) |

岛上还有老獭、螃蟹裁缝、芦花鸡、青蛙卫兵和书虫，62 条小鱼干，三只走丢的小鸡，三顶帽子，以及两座只有漂过去才到得了的小岛。每找到一罐，天色就晚一点。

## 第二章：远海

![张开桌布滑翔，底下是竹笛岛](docs/fly.jpg)

灯塔亮起来以后，光照到了更远的海上。四座大岛、四座小岛和一片云上的浮岛连成一张地图，能看到的地方都飞得到。标题画面里点“直接去远海”可以跳过第一章。

- **滑翔、飞行、滑行**：空中再按一次跳，张开桌布；踩进绿光柱会被风托上去；风铃猫按住跳能一直往上飞；下坡按住 Shift，肚皮贴地滑。
- **五种样子**：除了本色胖胖，还能变成风铃猫、炉火猫、雪糕猫和雷毛猫，各有一个技能和一个绝技，也各有去得了的地方。炉火猫能踩岩浆，雪糕猫踩水成冰。两种元素先后打中会起反应。
- **灰团子**：没有光的地方积出来的灰，会追、会咬、会吐灰球。云顶有一个戴王冠的，套上壳以后要用对应的样子才敲得碎。
- **点灯**：没点灯的岛是灰蒙蒙的，灯一亮，颜色从灯脚下漫回来。
- **十一位新居民**，五件支线，两场计时赛，24 个宝箱，42 根加力气的羽毛，攒下的珍珠可以找狐狸阿金磨爪子。摸过的石碑可以在海图上传送。

| 云顶的灰大王 | 黄昏的夜光沼 |
| :-- | :-- |
| ![风铃猫对上戴王冠的灰大王](docs/king.jpg) | ![雷毛猫站在蘑菇屋旁](docs/marsh.jpg) |

![远海海图](docs/chart.jpg)

## 操作

| | 键盘和鼠标 | 触屏 |
| :-- | :-- | :-- |
| 走 | WASD 或方向键 | 左侧摇杆 |
| 跳 | 空格，按久一点跳得高 | 跳 |
| 挥爪，空中变成坐下去 | J 或点鼠标 | 爪 |
| 喵、说话、用东西 | E | 喵 |
| 转视角 | 拖动 | 拖动画面 |
| 冲刺、肚皮滑行 | 按住 Shift | 冲 |
| 技能、绝技 | Q、R | 右下的彩色圆钮 |
| 变身 | 1 到 5 | 右侧头像 |

## 画质

![光追档：黄昏的海面映着灯塔、小屋和胖胖](docs/ray.jpg)

标题画面和暂停菜单里都有“画质”，分流畅、标准、精细、极致、光追五档，每一项也能单独调，分辨率最高 8K。第一次打开会按显卡自动选一档，光追要自己开。

- **光线追踪**：把群岛的静止布景整理成包围盒树，着色器沿真实三角形追踪光线，算出反弹的环境光和画面外的水面倒影。浏览器还用不了显卡的 RT 核心，所以走的是普通着色器；会动的角色和草用屏幕空间的效果补上。
- **精细档以上**：屏幕空间环境光和水面反射、体积光柱。
- **分辨率设为自动**时，帧率不够会自己降清晰度。

## 接上后端之后

![两只胖胖在岛上相遇](docs/together.jpg)

- **同岛的猫**：能实时看到别的玩家，也听得见他们喵。
- **和影子赛跑**：排行榜存的是整条路线，可以和任何一名的影子同场赛跑。服务器会沿路线核对速度、路径和拿罐头的位置，对不上就不收。
- **爪印留言**：用词表拼一句话留在脚下，别人路过能看到、能点赞。
- **胖胖护照**：用 12 位护照号换设备接着玩。

在线版的页面和后端都从 Cloudflare Workers 的同一个域名发出，页面内容取自本仓库的 GitHub Pages，推送后几分钟内自动更新。也可以直接打开 [GitHub Pages 版](https://hicojuxy.github.io/punpun-lighthouse/)，但国内有些网络连不上它；两个地址的存档各存各的，用护照可以搬过去。连不上后端时自动变成单机：剧情、存档、和自己的影子赛跑照常可用。Pages 版的后端地址写在 `public/index.html` 的 `<meta name="api">` 里，自己运行时用页面所在的服务器。

## 运行

需要 Node.js 22.15 以上，不用安装依赖，也不用构建。

```sh
npm start        # http://127.0.0.1:8788
npm test
```

可用环境变量 `PORT`、`HOST`、`DB_FILE`；放在反向代理后面时设 `TRUST_PROXY=1`。也可以部署到 Cloudflare Workers，数据存在 Durable Object 里：

```sh
npx wrangler deploy
```

## 代码

| 位置 | 内容 |
| :-- | :-- |
| `public/js/level.js` | 地形、碰撞体、道具位置，浏览器、服务器和测试共用 |
| `public/js/physics.js` | 胖胖的身体：跑、跳、坐、弹、漂、被风吹 |
| `public/js/build.js` | 造型工具：卡通材质、描边、圆角积木、把软球揉成一体的雕塑、合批 |
| `public/js/cat.js`、`cast.js` | 胖胖、岛民和道具的造型 |
| `public/js/nature.js` | 地面、草、树、海、云和天 |
| `public/js/world.js`、`post.js` | 地标建筑、七档天色、环境光、光柱、泛光和调色 |
| `public/js/far.js`、`farland.js`、`farcast.js` | 远海的数据、地貌建筑、居民和灰团子 |
| `public/js/foes.js`、`powers.js` | 灰团子的行为，五种样子的技能和伤害 |
| `public/js/quest.js`、`adventure.js` | 第二章的剧情任务，以及把玩法串起来 |
| `desktop/`、`public/sw.js` | Windows 单文件版（`desktop/build.ps1` 打包），网页离线缓存 |
| `public/js/quality.js` | 画质分档和自动选档 |
| `public/js/trace.js`、`bvh.js`、`bvh-worker.js` | 光线追踪：搭包围盒树、在着色器里求交点 |
| `public/js/audio.js` | 现场合成的音乐和音效 |
| `server/harbor.js` | 排行榜、留言、存档、多人同步，Node 和 Cloudflare 共用 |
| `server/ws.js` | 手写的 WebSocket 服务端 |

测试里有一只机器猫，会按真实物理走完四座岛的机关，也会确认体重不对时确实过不去；远海的滑翔路线、滑雪道、蘑菇弹跳和灰大王也都由它先试一遍。

没有用任何外部模型或贴图，画面全部由代码生成；界面里的罐头、头像和地图，是开场时给真模型拍的照片。造型沿用[胖胖群岛](https://punpunmaau.com/islands/)。三维渲染用 [three.js](https://threejs.org)（MIT 许可，见 `public/vendor/three-LICENSE.txt`）。界面字体是[站酷庆科黄油体](https://github.com/googlefonts/zcool-qingke-huangyou)（SIL OFL 1.1 许可，见 `public/font/OFL.txt`），只保留了游戏里用到的字。

---

**Punpun Lights the Lighthouse** is a browser 3D adventure. Play a grumpy, chubby cat who gets heavier by eating and lighter by visiting the litter box, and use the right weight to solve each island. The game is in Chinese.
