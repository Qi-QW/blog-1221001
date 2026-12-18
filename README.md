# 这就是一切的开端 (`1221001.xyz`)

基于 **Astro + Pages CMS + GitHub Pages** 构建的个人静态博客。

## 本地预览

```powershell
npm install
npm run dev
```

打开 `http://localhost:4321` 即可实时预览。

## 上线到 `1221001.xyz`（四步完成）

### 1. 推送到 GitHub
在 GitHub 新建一个仓库（例如 `blog-1221001`，Public 公开仓库即可免费使用 GitHub Pages + 自定义域名），在本地项目目录执行：

```powershell
git init
git add .
git commit -m "init: 这就是一切的开端"
git branch -M main
git remote add origin https://github.com/<你的GitHub用户名>/blog-1221001.git
git push -u origin main
```

### 2. 开启 GitHub Pages 自动部署
进入 GitHub 仓库 → **Settings** → **Pages**：
- **Build and deployment → Source**：选择 **GitHub Actions**；
- 等待 Actions 里 `Deploy Astro Blog to GitHub Pages` 跑绿；
- 在 **Custom domain** 填入 `1221001.xyz`（`public/CNAME` 已预置）。

### 3. 在阿里云 DNS 添加解析（完全不动现有 HA 解析）
登录阿里云云解析 DNS，进入 `1221001.xyz`，新增以下 **4 条 `@` 的 `A` 记录**（以及可选 1 条 `www` 的 `CNAME`）：

| 记录类型 | 主机记录 | 记录值 | 说明 |
| :--- | :--- | :--- | :--- |
| `A` | `@` | `185.199.108.153` | GitHub Pages |
| `A` | `@` | `185.199.109.153` | GitHub Pages |
| `A` | `@` | `185.199.110.153` | GitHub Pages |
| `A` | `@` | `185.199.111.153` | GitHub Pages |
| `CNAME` | `www` | `<你的GitHub用户名>.github.io` | 可选，`www` 自动跳主域 |

> 不要修改域名 NS，也不要动之前给 Home Assistant 配的二级域名 `AAAA` 记录。

解析生效（通常 2~10 分钟）后，回到 GitHub Pages 设置勾选 **Enforce HTTPS**，即可通过 `https://1221001.xyz` 访问。

### 4. 开启手机端发布（Pages CMS）
1. 手机浏览器打开 `https://app.pagescms.org`，用 GitHub 账号登录并选择本仓库；
2. 即可直接看到「文章」「关于页面」「站点设置」中文可视化后台；
3. 浏览器菜单点 **「添加到主屏幕」**，以后手机点图标就能写文章、相册选图、一键发布。
