# RA2 · 3D 重制档案 — 磁爆线圈 & 光棱塔

> 用纯 **Three.js** 代码程序化重建的《红色警戒 2》双塔微缩场景：黄昏沙漠军事底座上，左边是苏军磁爆线圈，右边是盟军光棱塔。全部几何体、材质、贴图、天空、环境反射、闪电与光棱特效都在浏览器里实时生成——**没有 Blender、没有 Sculta、没有任何外部 3D 模型或模型贴图**。

**在线体验：见本仓库主页 About 中的 Demo 链接（支持手机浏览器直接打开，触控旋转 / 缩放 / 一键齐射）。**

![双塔全景](docs/overview.jpg)

## 两座塔

### 磁爆线圈（左）
- 与光棱塔基本等高的修长塔身（总高 ≈ 5.13，底宽 1.64，高宽比 ≈ 3.1 : 1）
- 四只高耸的红色装甲爪环抱深灰电机鼓座与四根粗黑馈线管
- 三层抛光铬环位置靠上、**自下而上逐层收小**：环心 y = 2.36 / 2.92 / 3.46，外半径 0.700 → 0.585 → 0.470
- 环间净空 0.295 / 0.305，间隙可见中心柱与下粗上细的锥形铜螺旋，每环由四根辐条与轮毂固定
- 细颈与大尺寸抛光金属球（半径 0.50）
- 开火：球顶放电极向靶标与地面连续释放**锯齿状链式电弧**（主弧 / 伴弧 / 分叉 / 环间跳弧 / 火花粒子 / 靶标闪光震动）

### 光棱塔（右）
- 深钴蓝八角装甲基座 + 8 只蓝色扶壁 + 发光通风口
- 银白塔身 + **6 道青蓝发光玻璃槽** + 6 根银色竖肋 + 表面线缆
- 蓝色碗形柱头 + 银色环 + 细颈
- **8 片外张多面棱镜叶片** + 8 片内层发光晶叶 + 中央水晶核心 + 5 颗环绕碎晶
- 开火：棱镜增亮、光环扩散、汇聚电荷，随后核心向天空射出**高能光棱光束**（地面冲击环 + 末端光斑 + 粒子）

| 磁爆线圈 | 光棱塔 |
| --- | --- |
| ![磁爆线圈](docs/tesla.jpg) | ![光棱塔](docs/prism.jpg) |

### 双塔齐射

![双塔齐射](docs/fire.jpg)

## 场景与渲染

- **微缩底座**：湿润混凝土顶板、黄黑警示条、金属铭牌、水洼、沙袋、油桶、弹药箱、靶标、电容箱、探照灯、飘动的苏 / 盟旗帜、远山与星空
- **PBR 材质**：MeshPhysicalMaterial（clearcoat 漆面装甲、transmission 晶体、玻璃、抛光铬、拉丝金属）；所有贴图由 Canvas 2D 程序化绘制
- **环境与灯光**：程序化天空 shader、PMREM 黄昏环境反射、方向主光 / 冷色轮廓光 / 夕阳补光、PCF Soft 阴影
- **后期**：ACES Filmic 色调映射、UnrealBloom、自写暗角 / 色散 / 胶片颗粒 / 分色偏调色
- **性能**：全套场景约 1,500 draw calls / 50 万三角面；桌面 Chrome（Apple GPU）约 60 fps

## 手机适配

- 顶部模式 Tabs、底部技能栏、机位 chips 与信息卡都做了竖屏重排；竖屏下自动切换为纵向取景机位
- **自动轻量模式**：触屏 / 小屏设备默认降低内部分辨率（DPR ≤ 1.35）、1024 阴影贴图、2× MSAA、减少粒子；也可用 `?quality=low` / `?quality=high` 强制
- **首屏轻量**：HTML + JS 为主包（JS 约 0.8 MB，gzip 约 0.2 MB），5 张参考图只有点开「比例参考」时才懒加载
- **离线缓存**：Service Worker 缓存 app shell，二次打开更快；支持添加到主屏幕（含 touch icon 与主题色）
- 支持 Open Graph 封面，分享到聊天 / 朋友圈时带标题、描述与预览图

## 操作

| 操作 | 说明 |
| --- | --- |
| 单指拖拽 / 双指缩放 / 双指平移（桌面：左键 / 滚轮 / 右键） | 旋转 / 缩放 / 平移 |
| 顶部 Tabs（桌面 `0` / `1` / `2`） | 双塔全景 / 磁爆线圈 / 光棱塔 |
| 底部 **Fire** 按钮（桌面 `F` / 空格） | 释放当前模式技能；双击画布复位机位 |
| 底部视角 Chips（桌面 `R` 复位） | 当前模式的 4 个机位 |
| 自动旋转（桌面 `A`） | 开关自动环绕 |
| 比例参考（`Esc` 关闭） | 查看网上参考图 |

## 本地运行

仓库里的 `web/` 是可直接部署的纯静态目录，无后端、无外链 CDN：

```bash
# 方式一：直接打开
open web/index.html

# 方式二：本地静态服务器（Service Worker 在 localhost 生效）
python3 -m http.server 8080 --directory web
# → http://localhost:8080/
```

### 从源码构建（可选）

```bash
npm install          # three + esbuild + playwright-core
npm run build        # src/ + assets-src/ → web/（index.html + app.js + sw.js + assets/）
npm run preview      # 本地预览 http://127.0.0.1:4180/
npm test             # Playwright 38 项端到端检查（桌面 1600×1000 + 手机 390×844@2x）
```

> `npm test` 默认调用 macOS 上的 Google Chrome，可用环境变量 `CHROME=/path/to/chrome` 指定其他 Chromium。

## 项目结构

```text
.
├─ web/                       ← GitHub Pages 发布目录（纯静态）
│  ├─ index.html              HTML shell + 内联 CSS + OG / 图标 / 移动端 meta
│  ├─ app.js                  esbuild 打包的 Three.js 运行时（约 0.8 MB）
│  ├─ sw.js                   Service Worker（离线缓存）
│  └─ assets/                 懒加载参考图 + OG 封面 + 图标
├─ src/
│  ├─ main.js                 渲染器 / 后期 / 交互 / 相机补间 / 公开 API
│  ├─ layout.js               双塔坐标与机位
│  ├─ env.js                  天空 / 远山 / PMREM 环境 / 灯光
│  ├─ materials.js            程序化 Canvas 贴图与 PBR 材质库
│  ├─ models/
│  │  ├─ helpers.js           几何辅助（圆环、放样、管线、光晕贴图…）
│  │  ├─ teslaCoil.js         磁爆线圈几何 + 链式电弧系统
│  │  ├─ prismTower.js        光棱塔几何 + 发光槽 / 棱镜冠 / 水晶核心
│  │  └─ diorama.js           底座 / 靶标 / 道具 / 旗帜 / 探照灯
│  ├─ fx/
│  │  ├─ particles.js         GPU 软粒子
│  │  └─ prismBeam.js         光棱充能 → 光束时间线
│  └─ index.template.html, sw.js
├─ assets-src/                构建用参考图 / OG 封面 / 图标
├─ scripts/                   build / serve / shot / test
├─ docs/                      README 截图
├─ .github/workflows/pages.yml
└─ package.json
```

## 说明

- 参考图仅用于造型 / 比例对照（见页面内「比例参考」弹窗），未复用其模型、几何或贴图。作者与来源：
  - Ska-Ara — [Red Alert 2 - Soviet Tesla coil](https://sketchfab.com/3d-models/red-alert-2-soviet-tesla-coil-deffdea10a0b4742bae2d6d16a743c67)
  - Ashley Aslett — [Red Alert Tesla Coil](https://sketchfab.com/3d-models/red-alert-tesla-coil-4bd324a642184dbe8741acd34c8854d2)
  - Gireada — [Tesla Coil Red Alert 2](https://sketchfab.com/3d-models/tesla-coil-red-alert-2-9c1d41ee5602406e9bc45258018c563f)
  - Ska-Ara — [Red Alert 2 - Allied Prism tower](https://sketchfab.com/3d-models/red-alert-2-allied-prism-tower-7b375220ea5a4c3c8de4c2fbc19c4b59)（仅对照）
  - dedmen — [RA2 Prism Tower](https://sketchfab.com/3d-models/ra2-prism-tower-b97e72f53cb44f68a8a16eed83c9f713)（仅对照）
- 本项目是同人技术演示，与 EA 及《命令与征服：红色警戒 2》权利人无关；相关名称与设定的权利归其所有者。
