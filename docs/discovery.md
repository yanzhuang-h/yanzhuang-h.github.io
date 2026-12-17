# 搜索与分享

## 更新作品或文章

作品目录使用 `.site/lib/featured-projects.json`。保留已公开的 `id`，目录里的 `/works/#id` 和独立页 `/works/id/` 都依赖它。独立页复用同一份介绍和插画。已有独立页的系列沿用自己的地址，避免用同一个 ID 再建一份作品卡。

站内搜索收录文字目录和公开作品，支持项目名、仓库名与系列集号。给旧作品补搜索入口时不用补收录日期。已有的 Atom 条目继续使用原 ID 与原地址。

封面用站内插画和目录短标题排版。旧笔记的分享摘要放在 `.site/lib/share-cards.cjs`，不改文章原文。新文章可以用自己的 `description`。封面均为 1200 × 630 的 JPEG，静态文件保存在 `content/img/share/`。

## 本机生成

在 `.site` 下安装锁定版本的依赖后运行以下命令。首次构建提供公开页面，第二次构建把生成的图片和对应元数据一起写入输出。

```powershell
npm.cmd run build
npm.cmd run cards
npm.cmd run build
npm.cmd run check:discovery
```

只重排部分封面时，可把第二行换成 `npm.cmd run cards -- aitc post-29078`。生成工具默认使用本机 Edge，也可设置环境变量 `CARD_BROWSER=chrome`。发布时带上本次变更的 JPEG。常规站点构建直接使用已提交的图片，不启动浏览器。如果新页面尚无专属封面，会先引用对应栏目或首页的图。

## 发布前检查

- 在作品目录点标题可打开单件作品。点「分享作品」优先请求系统分享，不支持时尝试复制链接，再回退到独立页。
- `check:discovery` 读取本地生成的 HTML、索引、订阅源、站点地图和 JPEG，检查地址、日期、尺寸、结构化数据及目录覆盖情况。
- 站点地图仅从公开目录与指定公开页面生成，保留原有归档和手稿入口。生成脚本不扫描个人资料库。
- 发布后用正式域名复核 [Open Graph](https://ogp.me/) 的标题、图片及 [文章结构化数据](https://developers.google.com/search/docs/appearance/structured-data/article)。第三方分享平台可能缓存旧预览。
