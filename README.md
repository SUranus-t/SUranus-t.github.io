# 王天硕个人作品集

静态网站，可使用GitHub Pages发布。包含3D首页、项目介绍、个人助手入口、PDF简历、照片及联系方式。

## 首次发布
1. 在自己的GitHub账号下创建公开仓库，例如 portfolio。
2. 将本目录中的 index.html、style.css、app.js、assets 文件夹和 .nojekyll 上传到仓库根目录。不要只上传ZIP文件。
3. 打开仓库 Settings → Pages。
4. Source 选择 Deploy from a branch；Branch 选择 main，目录选择 / (root)，保存。
5. 等待Pages部署完成，使用Pages显示的访问链接。项目站点通常为 https://用户名.github.io/portfolio/。

## 以后更新
在同一仓库中更新对应文件，Pages会重新发布，地址保留。
- index.html：页面文字、布局结构与联系信息。
- style.css：视觉样式与曲线颜色。
- app.js：3D交互、复制按钮、项目详情和助手链接。
- assets/resume.pdf：供访客下载的简历。
- assets/image1.jpg：个人照片。

个人助手入口：https://udify.app/chat/Nlipw62JL6BFAfRg
当前为外链入口，不依赖API密钥；助手是否可访问取决于Dify分享设置和访客网络。
图中的地磁曲线为示意数据。分级数据演示支持原始/L1/L2切换、异常事件定位、重建结果对照与CSV下载。
演示使用合成数据与预设标签，不代表在线模型推理。
解压后双击index.html可以先在本地查看。复制按钮的可用性受浏览器权限影响。

## 参考
https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
