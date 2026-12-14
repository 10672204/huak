# HUAK® 个人作品集

## 使用 GitHub Pages 上线
1. 在 GitHub 新建仓库（免费账号建议选择 Public），仓库名例如 huak-portfolio
2. 解压本压缩包，将 HUAK-GitHub-Pages 文件夹里的全部内容上传到仓库根目录，而不是再套一层文件夹
3. 确认 .github/workflows/pages.yml 也已上传；压缩包包含该隐藏目录
4. 打开仓库 Settings → Pages → Build and deployment → Source，选择 GitHub Actions
5. 打开 Actions → Publish HUAK Portfolio → Run workflow，选择 main 并运行
6. 等待部署成功，在 Settings → Pages 查看网址，通常为 https://你的用户名.github.io/huak-portfolio/

网站已包含编译完成的加载页，不需要安装依赖或构建即可发布。以后修改并提交到 main 会自动更新。

## 文件说明
- index.html：页面、简历和项目内容入口
- style.css：样式
- app.js：交互
- scene.js、basket-ripple.js：3D 篮子与反馈
- assets/：所有图片、简历、作品素材和字体
- vendor/：本地库与编译后的加载页
- src/LoadingScreen.tsx：加载页源代码
- loading.vite.config.js：加载页打包配置

修改加载页源代码后，运行 npm install 和 npm run build:loading，再提交 vendor/loading/loading.js。
本地预览：在本目录运行 python3 -m http.server 5173，访问 http://localhost:5173。

## 素材来源
摩友主图：Chris Henry / Unsplash https://unsplash.com/photos/pO6Zu1tRUlA
T3主图：Miguel Dominguez / Unsplash https://unsplash.com/photos/a-IIHnTpJaA

简历和作品保留原图内容，公开仓库内的联系方式也会公开。没有包含原 Sites 的 Git 信息、凭据或 node_modules。
