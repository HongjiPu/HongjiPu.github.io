# 编辑指南 / Editing Guide

网站的**内容**和**样式**是分开的。日常更新只需要改 `_data/` 下的 YAML 文件和几个
Markdown 页面 —— 不用碰 HTML 或 CSS。

---

## 1. 改内容 —— 改这几个文件就够了

| 想改什么 | 改哪个文件 |
| --- | --- |
| **Research Interests 研究图谱** | `_data/graph.yml` |
| **首页大图上方的滚动卡片** | `_data/featured.yml` |
| **News 消息栏** | `_data/news.yml` |
| **Publications 出版物栏** | `_data/publications.yml` |
| **Academic Service 学术服务 / 获奖栏** | `_data/service.yml` |
| **Research 两个板块 / 模块 / 项目** | `_data/research.yml` |
| 首页 About / Education / Research Interests（三个 topic） | `index.md` |
| 首页大图上的标题和副标题 | `index.md` 最上面的 front matter |
| Experience 经历 | `experiences.md` |
| Academic 学术服务页（内容读 `_data/service.yml`） | `academic.md` |
| Hobbies（Beyond the Desk） | `hobbies.md` |
| **Touring 旅行地图（地球 + 游记）** | `_data/travel.yml`，照片放 `images/travel/` |
| 中文页 | `cn.md` |
| 姓名、邮箱、社交链接、导航栏 | `_config.yml` |

---

## 2. News 消息栏

`_data/news.yml`，**最新的放最上面**：

```yaml
- date: "2026.07"
  icon: "🎉"
  text: >
    <a href="https://arxiv.org/abs/xxxx" target="_blank">论文标题</a> 被
    <strong>NeurIPS 2026</strong> 接收！一句话说明。
```

- `date` 会自动加上方括号显示成 `[2026.07]`
- `icon` 可留空。常用：🎉 录用 · 🚀 发布 · 📌 其他 · 🏆 获奖
- `text` 里可以直接写 HTML：`<a>` 链接、`<strong>` 加粗、`<em>` 斜体
- 消息多了会在框内滚动，不会把页面撑长

### 给消息配图（可选）

把图片放进 `images/news/` 目录，然后加三个字段：

```yaml
- date: "2026.07"
  icon: "🎉"
  image: /images/news/paper-2026.jpg    # 图片路径
  image_alt: "论文示意图"                # 替代文字，可选
  url: "https://arxiv.org/abs/xxxx"      # 点图跳转，可选（外链自动开新标签页）
  text: >
    论文标题被 <strong>NeurIPS 2026</strong> 接收！
```

- **不写 `image` 就是纯文字条目**，两种可以混着排
- 图片会按 **4:3** 裁成缩略图，建议用横图、短边不小于 400px
- 鼠标悬停时图片会轻微放大
- `images/news/` 里的 `sample-*.jpg` 是占位图，换成你自己的之后可以删掉

---

## 2.5 首页大图上方的 Featured 区块

`_data/featured.yml`。左边白底文字、右边配图，下方一排标签可切换，也会每 7 秒自动轮换。

```yaml
cards:
  - date: "2026年5月"
    title: "大标题，会自动带一个蓝色 › 箭头"
    excerpt: >
      标题下面那段摘要，两到四行最好看。
    url: /research/foundations/          # 点标题跳到哪
    image: /images/featured/xxx.jpg      # 右侧配图
    tab: "下方标签的短标题"               # 不写就用 title
```

- 配图放进 `images/featured/`，**建议横图、宽 1200–1600px**。默认完整显示在白底上，
  适合论文流程图；如果是照片想裁切铺满，在那张卡片里加一行 `fit: cover`
- 增删卡片直接改这个列表，下方标签栏会自动跟着变
- 手机上配图会自动隐藏（优先保证文字可读），标签只显示前两个
- 浏览器窗口高度小于 780px 时整块自动隐藏，把首屏让给姓名和定位

> 现在的四张图都是从论文 PDF 里截的 Figure 1（4 倍分辨率），论文更新了图就重新截一张同名替换。

---

## 2.8 研究图谱

`_data/graph.yml`。首页 Research Interests 那块的点状关系图。

```yaml
nodes:
  - id: rl                    # 唯一标识，别的点靠它引用
    label: "Reinforcement Learning"
    weight: 80                # 1-100，决定点的大小和颜色深浅 = 主次
    orbit: 1                  # 0=中心  1=内圈核心方向  2=外圈具体课题
    angle: 150                # 角度，0=正右，逆时针为正。不写则本圈自动均分
    note: "鼠标悬停时显示的一句话"
    links: [marl]             # 除自动连中心外，还连到哪些点
```

- **weight 就是"主次"** —— 点越大、颜色越深。按你的实际投入自己调，中心固定 100
- **内圈会自动连到中心**，外圈必须用 `links` 指明挂在哪个方向下
- **angle 用来避免文字打架**。改完刷新看一眼，两个点角度太接近标签就会叠在一起；
  外圈相邻至少留 30°
- 颜色是一条单色阶（浅→深），不用改；加点删点都不用动代码
- 手机上图形会自动换成表格（图缩小后标签看不清），无需额外处理

---

## 3. Publications 出版物栏

`_data/publications.yml`。顺序随便写，页面会按 `year` / `month` 自动排序。

```yaml
highlight_authors:     # 你名字的各种写法，命中任意一个就自动加粗
  - "Hongji Pu"
  - "H Pu"

categories:            # 筛选按钮，按这里的顺序显示
                       # 和 _data/research.yml 的 module 名字保持一致
  - Reliability & Verification
  - Self-Evolving Agents
  - World Models for Networks
  - Efficient Agent Infrastructure
  - Education AI
  - Finance AI

items:
  - title: "论文标题"
    authors:                             # 用哪种写法都行，见 highlight_authors
      - Hongji Pu†                       # 共同一作在名字后面加 †，通讯作者加 ~
      - 合作者†                           # 加粗匹配会忽略这些符号，不影响你的名字变粗
      - 另一位合作者
    venue: "Under review at ICLR 2027 · arXiv:2610.01048"
    year: 2026
    month: 10                            # 可选，用于同年内排序
    category: "World Models for Networks"  # 必须是上面 categories 里的一个
    extra_categories: ["Self-Evolving Agents"] # 可选，同时出现在别的方向下
    selected: true                       # 可选，出现在默认的 "show selected"
    links:
      - name: Paper                      # Paper / Code / Demo / Slides 各有图标
        url: "https://..."
      - name: Code
        url: "https://github.com/..."
```

页面顶部三个切换：`show selected` / `show all by date` / `show all by topic`，
外加搜索框和方向筛选，全部自动生成。

### 没挂 arXiv 的论文怎么放

PDF 放进 `file/papers/`，slides 放进 `file/slides/`，然后 `url` 直接写站内路径
（开头的 `/` 别省，`site.url` 会自动补上）：

```yaml
    links:
      - name: Paper
        url: "/file/papers/RubricWorld.pdf"
```

- 文件名别带空格和括号，否则链接要转义，容易出问题
- `_data/research.yml` 里的 `links` 用法完全一样
- 单个文件尽量控制在 10 MB 以内（GitHub Pages 有流量额度）

**代码**放进 `file/code/<项目名>/`，并在 `_config.yml` 的 `exclude` 里（已经加好了），
所以它不进站点构建，只在 GitHub 仓库里浏览 —— notebook 在 GitHub 上会直接渲染。
`links` 的 `url` 写 GitHub 的目录地址：

```yaml
    links:
      - name: Code
        url: "https://github.com/HongjiPu/HongjiPu.github.io/tree/main/file/code/<项目名>"
```

发布代码前记得：清空 notebook 输出、删掉写死的本地路径和他人署名，
每个目录配一个 `README.md` 说明算法。

**作者标记**：共同一作写 `†`，通讯作者写 `~`，直接跟在名字后面（`Hongji Pu†`）。
图例在 `publications.md` 顶部那一行，改了符号记得同步改图例。
第一个 link 会挂在论文标题上，所以把最想让人点的那个放第一位
（通常是 Paper，没有 Paper 就放 Code）。

---

## 3.2 Academic Service 学术服务 / 获奖栏

`_data/service.yml`。首页 Publications 下面那一栏，一行一条：左边身份，右边会议或项目。

```yaml
service:
  - role: "Reviewer"
    venue: "Agentic Labs Workshop at AAAI 2027"
    url: "https://..."          # 可选，给 venue 挂链接

awards:                          # 留空 [] 就不显示
  - role: "奖项名"
    venue: "颁奖方 / 年份，一句话"
```

- 按重要程度排，最重要的放最上面
- `awards` 有内容后，首页栏目标题自动从 **Academic Service** 变成 **Service & Awards**，
  列表分成 Service / Awards 两组；中文页的标题也会自动从「学术服务」变成「学术服务与获奖」
- 同一份数据还用在 `/academic/` 页和中文页（`cn.md` 的「学术服务」），改一处三处都变
- `/academic/` 页的标题和副标题写在 `academic.md` 顶部，**不会**自动变——加了奖项后记得手动改
  （比如副标题补上 awards）。这个页面目前不在导航栏里，只能直接访问网址

---

## 3.5 Touring 旅行地图

Beyond the Desk 页面里那个可以拖动、缩放的地球，以及下面按时间排的游记列表，
**全部由 `_data/travel.yml` 生成**。文件开头有完整的字段说明，常用操作：

**加一次旅行**：在 `trips:` 下面照着已有的格式加一块，`date` 决定排序（`"2027-03"` 这种，一定加引号），
`when` 是页面上显示的文字。列表自动按时间从新到旧排，统计数字（地点数、国家数、年份跨度）也自动算。

**加一个地点**：在那次旅行的 `places:` 下加一块。坐标是 **`[经度, 纬度]`**（经度在前！），
可以在 Google 地图上右键地点复制坐标 —— 它给的是"纬度, 经度"，要**倒过来**填。

```yaml
      - id: kyoto                 # 唯一，只用英文小写和连字符
        name: "Kyoto"
        name_zh: "京都"
        country: "Japan"          # 同一个国家写法保持一致，否则会被算成两个国家
        coords: [135.7681, 35.0116]
        zoom: 11                  # 点 "Closer look" 时放大到多少，城市 9–11，景区 11–12
        note: >
          你自己的游记，几句话就好。
        photos:
          - src: /images/travel/kyoto/fushimi.jpg
            caption: "Fushimi Inari, early morning"
```

**加照片**：放进 `images/travel/<地点id>/`，再在 `photos:` 里写路径。第一张是卡片顶部大图（4:3 裁切），
其余变成缩略图，点开是全屏浏览（左右键翻页）。建议长边 1600–2000px，单张 500 KB 以内。
有照片的地点，游记列表里会多一个小相机图标。

**现在的 `note` 都是对地点本身的简短介绍**，当占位用的，随时换成你自己的话。

**其他**

- 每个地点都有分享链接：`/hobbies/#touring/cairo`，打开就直接飞到那里并弹出卡片。
  正文里也能这样链：`<a href="#touring/hurghada">Hurghada</a>`（Snorkeling 那段就是这么写的）
- `kind: base` = 现在住的地方（固定排第一，加 `current: true` 的地点有脉冲圆点）；
  `kind: hometown` = 家乡（深色圆点，排最后）
- 圆点颜色按年份从灰蓝渐变到亮蓝，越近越亮；放大到一定程度前，挨得近的地点会合成带数字的圆圈
- 底图是 [OpenFreeMap](https://openfreemap.org)（OpenStreetMap 数据，免费、无需密钥）；
  地图库 MapLibre GL 已经下载到 `assets/vendor/`，不依赖外部 CDN。底图服务器万一连不上，
  地球仍会用 `assets/data/land-110m.geojson` 画出陆地轮廓和所有地点
- 样式在 `assets/css/theme.css` 第 15 节，逻辑在 `assets/js/travel-globe.js`，平时都不用动

---

## 4. Research 两个板块

`_data/research.yml` 的结构是 **pillar（板块）→ module（模块）→ project（项目）**：

```yaml
pillars:
  - key: applications        # 不要改 key，页面靠它取数据
    number: "01"
    title: "AI Applications"
    tagline: "首页板块上显示的一句话"
    blurb: "板块页面顶部的一段话"
    url: /research/applications/
    modules:
      - name: "Finance AI"
        summary: "这个模块在做什么"
        projects:
          - name: "Finance Router"
            summary: "一两句话介绍"
            status: "In progress"        # 可选的小徽章
            venue: "NeurIPS 2026"        # 可选
            tags: ["Routing", "Finance"] # 可选
            links:
              - name: Paper
                url: "#"                 # 还没有就先留 "#"
              - name: Code
                url: "#"
```

### 一个模块里分几条线索（tracks）

模块里的工作如果明显分成几条不同的线索（比如 Finance AI 就分成四条），
把 `projects:` 换成 `tracks:`，每条线索下面再写自己的 `projects:`：

```yaml
      - name: "Finance AI"
        summary: "这个模块整体在做什么"
        tracks:
          - name: "Volatility forecasting and control"   # 小标题，会大写加字距显示
            summary: "这条线索在做什么，一两句"
            projects:
              - name: "..."
                summary: "..."
```

`projects:` 和 `tracks:` 二选一，只写 `projects:` 就是原来的平铺样式，
模板两种都认，不用改代码。

- 加一个新模块 = 在 `modules:` 下加一块；加一篇 paper = 在 `projects:` 下加一块
- 两个 pillar 页面分别是 `research/applications.md` 和 `research/foundations.md`，
  它们只有一行 `include`，正常不用改

### 这份数据在三个地方复用

改一次 `_data/research.yml`，三处会同步更新：

| 位置 | 用的组件 | 样子 |
| --- | --- | --- |
| 首页 **04 — Publication** | `research-mini.html` | 两个紧凑的深色小卡片 |
| `/research/` 页面 | `research-split.html` | 两个整幅大面板 |
| 两个 pillar 页面 | `research-pillar.html` | 模块 + 项目卡片全展开 |

想在首页再加一个整幅深色版本（原来那个），在 `_layouts/home.html` 的那段 Liquid 注释块（`comment` / `endcomment`）位置贴回这几行：

```liquid
<section class="band band--navy">
  <div class="shell">
    <span class="eyebrow eyebrow--light">Research</span>
    <h2 style="color:#fff;margin:0 0 10px;">Two pillars</h2>
    <p style="max-width:56ch;margin:0 0 44px;">你的介绍语</p>
    {​% include research-split.html %}
  </div>
</section>
```

---

## 5. 首页大图区

在 `index.md` 最上面：

```yaml
hero_title: "Hongji Pu"
hero_lede: "大标题下面那句话"
hero_meta:                    # 底部三个带小方块的标签
  - "Financial Engineering · UIUC"
  - "Quantitative Research"
quote: "深色引言条里的那句话"   # 删掉这两行就不显示引言条
quote_label: "Point of view"
```

背景图是根目录的 `hero.jpg`，换图直接替换这个文件，或在 `_config.yml` 里
改 `owner.hero_img`。**建议换成一张横向、中间偏暗、和你研究方向相关的大图** ——
现在的 `hero.jpg`（打铁）和 `bio_photo.jpg`（猫）大概率是模板自带的占位图。

---

## 6. 导航栏和个人信息

`_config.yml`：

```yaml
owner:
  name: Hongji Pu
  role: MSFE · UIUC        # 侧栏名字下面那行
  email: ...
  github: ...              # 填了才会显示对应图标
  linkedin: ...
  scholar: ...             # 填完整 URL
  cv: /file/CV.pdf         # 取消注释就会显示 CV 链接

links:                     # 顶部导航栏，顺序即显示顺序
  - title: About Me
    url: /
```

---

## 7. 改样式

所有样式集中在 `assets/css/theme.css`，最上面是一组变量：

```css
--navy:  #051C2C;   /* 主色，深海军蓝 */
--blue:  #2251FF;   /* 强调色 */
--cyan:  #00A9F4;   /* 次强调色 */
--serif: ...        /* 标题字体 */
--sans:  ...        /* 正文字体 */
```

改这几个变量就能整站换色，不用逐条改。

---

## 8. 本地预览

这台 Mac 自带的 Ruby 是 2.6（太老，装不了 Jekyll），所以本地预览用一个单独的 conda 环境 `jekyll`
（Ruby 3.3 + `github-pages`，和 GitHub 线上构建同一套版本）。

**每次预览：**

```bash
conda activate jekyll
cd ~/Documents/GitHub/个人主页/HongjiPu.github.io
bundle exec jekyll serve
```

然后打开 http://localhost:4000 ，改文件会自动重新构建（改 `_config.yml` 除外，要停掉重开）。
按 `Ctrl+C` 停止。构建出来的 `_site/` 已经在 `.gitignore` 里，不会被提交。

**只想检查能不能构建**（不开服务器）：`bundle exec jekyll build`，最后显示 `done in … seconds` 就是成功。

**换了电脑 / 环境被删了，重新装一次：**

```bash
conda create -n jekyll -c conda-forge ruby=3.3 c-compiler cxx-compiler make pkg-config libffi
conda env config vars set -n jekyll GEM_HOME=/opt/anaconda3/envs/jekyll/share/rubygems GEM_PATH=/opt/anaconda3/envs/jekyll/share/rubygems RUBYOPT=-Eutf-8
conda activate jekyll
"$CONDA_PREFIX/bin/gem" install bundler
cd ~/Documents/GitHub/个人主页/HongjiPu.github.io
bundle install
```

这几处看着多余，其实都踩过坑：

- `GEM_HOME` / `GEM_PATH`：conda 的 Ruby 只让 `gem` 命令装到 `share/rubygems`，`bundle` 和 `jekyll` 默认不去那里找，
  不设会报 `Could not find gem 'github-pages' in locally installed gems`
- `RUBYOPT=-Eutf-8`：仓库路径里有中文（`个人主页`），终端没设 UTF-8 时构建会报
  `incompatible encoding regexp match (ASCII-8BIT regexp with UTF-8 string)`
- `"$CONDA_PREFIX/bin/gem" install bundler`：VS Code 内置终端里 conda 环境的路径可能排在 `/usr/bin` 后面，
  这时 `bundle` 会用到 macOS 自带的 Ruby 2.6 版本而报错；装一份到 `share/rubygems/bin`（它总在最前面）就稳了

- `_config.yml` 里的 `force_polling: true`：同样因为路径里有中文，macOS 的文件监听收不到改动事件，
  不开轮询的话 `jekyll serve` 不会自动重新构建，改了文件刷新页面也看不到变化

自检：`conda activate jekyll` 之后 `which bundle` 应该显示 `/opt/anaconda3/envs/jekyll/share/rubygems/bin/bundle`。

**上线**：本地看没问题就 `git push`，GitHub 会自动重新构建网站，一两分钟后生效
（仓库 Settings → Pages 里能看到构建状态）。

---

## 备份

改版前的 layouts / includes / index.md / publications.md 都在
`backup/pre-redesign/`。
