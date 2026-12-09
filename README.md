# PyCode Gym · Hot100 + PyTorch 交互学习平台

已经将此前 Online Ready 版本的主课程及基础语法课程直接上传到本仓库。为降低 GitHub Pages 部署时的依赖错误，两个 HTML 页面均已内联所需 CSS 和 JavaScript，不再依赖本地项目的其他源码文件。

## 在线使用

在仓库页面打开 **Settings → Pages**，将 **Build and deployment** 的 Source 设为 **Deploy from a branch**，Branch 设为 **main**，Folder 设为 **/(root)**，点击 **Save**。

Pages 构建成功后，站点地址应为： https://dr-nanmu.github.io/pycode-gym/

- `index.html`: Hot100、PyTorch、Loss、算法知识点与执行轨迹、独立编程训练。
- `basics.html`: Python 基础语法交互课程。

## 进度迁移与保存

- 学习记录和草稿保存于当前网站的 `localStorage`，同一域名、同一浏览器下重新打开一般会保留。
- 网站提供 JSON 备份/恢复功能。切换到 GitHub Pages 域名前，请在旧版导出学习进度，然后在新网址导入。
- GitHub Pages 不会自动在多个设备间同步进度；跨设备实时同步还需后续接入账号与云端数据库。
- 浏览器中的 Python 执行环境依赖网络首次加载 Pyodide。

## 维护

后续修改本仓库的网页文件会更新部署站点。**这是静态网站，尚无后台服务器或账号系统。**
