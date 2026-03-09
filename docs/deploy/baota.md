# SaaS MVP 基于宝塔面板的部署方案

## 一、部署目标
- 前端：构建后以 Nginx 静态站点方式托管
- 后端：Uvicorn 常驻进程（通过宝塔 Supervisor 插件或 systemd）
- 反向代理：Nginx 将 `/api/` 转发到后端 `127.0.0.1:8000`
- HTTPS：使用宝塔的一键申请证书

## 二、服务器准备
- 建议：一台有固定公网 IPv4 的云服务器（CentOS/Ubuntu 均可）
- 安装宝塔面板（官方脚本）
- 在阿里开放平台将该服务器公网 IP 加入“绑定 IP 白名单”

## 三、代码与运行环境
1. 创建目录：`/www/wwwroot/saas_mvp`
2. 上传项目代码到该目录（或通过 git 拉取）
3. Python 环境
   - 安装 Python3.11+ 与 venv
   - `cd /www/wwwroot/saas_mvp/backend`
   - `python3 -m venv /www/venv/saas_mvp`
   - `source /www/venv/saas_mvp/bin/activate`
   - `pip install -r requirements.txt`
4. 配置 `.env`（放在 `backend/`）示例：

```
SECRET_KEY=replace_with_random_secure_string
SQLALCHEMY_DATABASE_URI=sqlite:///./app.db
REDIS_URL=redis://127.0.0.1:6379/0
ALIBABA_APP_KEY=你的AppKey
ALIBABA_APP_SECRET=你的AppSecret
ALIBABA_REDIRECT_URI=https://你的域名/auth/alibaba/callback
```

> 若使用 Postgres，将 `SQLALCHEMY_DATABASE_URI` 换为 `postgresql://user:password@host:5432/dbname`

## 四、后端常驻进程
### 方案 A：宝塔 Supervisor 插件（推荐）
- 程序名：`saas_mvp_backend`
- 命令：`/www/venv/saas_mvp/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000`
- 工作目录：`/www/wwwroot/saas_mvp/backend`
- 勾选开机自启、异常重启

### 方案 B：systemd
新建 `/etc/systemd/system/saas_mvp_backend.service`：

```
[Unit]
Description=saas_mvp_backend
After=network.target

[Service]
WorkingDirectory=/www/wwwroot/saas_mvp/backend
ExecStart=/www/venv/saas_mvp/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
Restart=always
User=root

[Install]
WantedBy=multi-user.target
```

执行：`systemctl daemon-reload && systemctl enable --now saas_mvp_backend`

## 五、前端构建与发布
```
cd /www/wwwroot/saas_mvp/frontend
node -v  # 确保 Node 18+
npm ci
npm run build
# 产物位于 /www/wwwroot/saas_mvp/frontend/dist
```

将站点根目录指向：`/www/wwwroot/saas_mvp/frontend/dist`

## 六、Nginx 站点配置
在宝塔“网站”中新增站点，域名为你的前端域名，启用 SSL 后，将配置替换为项目根目录 `deploy/nginx-bt.conf` 内容，并将其中的路径、域名按需修改。

关键点：
- `root` 指向前端构建产物 `dist`
- `/api/` 反代到 `http://127.0.0.1:8000/`

## 七、阿里开放平台对接要点
- 绑定 IP 白名单：填写服务器公网 IPv4
- 回调地址：`https://你的域名/auth/alibaba/callback`（需与后端配置保持一致）

## 八、验证与常见问题
- 健康检查：`https://你的域名/api/v1/health` 返回 `{"status":"ok"}`
- 前端可打开首页，点击 Login (Simulation) → Authorize Alibaba.com → 回跳后 Sync Products
- 若授权时报 IP 白名单错误：再次确认服务器实际出口 IP 是否与白名单一致
- 若前端跨域：在后端配置中将前端域名加入允许来源列表

## 九、灰度与日志
- Nginx 访问日志、错误日志可在宝塔日志查看
- 后端日志：Supervisor 或 `journalctl -u saas_mvp_backend -f`

