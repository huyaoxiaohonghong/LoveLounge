# LoveLonge 管理系统

一个基于 Spring Boot + Vue 3 的个人管理系统，包含后端 API、Web 管理端和微信小程序。

## 技术栈

### 后端 (Backend)
- **JDK**: 25 (Preview Features Enabled)
- **Framework**: Spring Boot 4.0.x
- **ORM**: MyBatis-Plus 3.5.x
- **Database**: MySQL 8.x
- **Cache**: Redis 7.x
- **Security**: Spring Security + JWT
- **API Doc**: Knife4j (Swagger)

### 前端 (Frontend)
- **Framework**: Vue 3.5 + TypeScript
- **Build Tool**: Vite 6
- **UI Library**: Ant Design Vue 4.x
- **State Management**: Pinia
- **Router**: Vue Router 4
- **HTTP Client**: Axios

### 小程序 (Miniprogram)
- 微信小程序原生开发
- Skyline 渲染引擎

## 项目结构

```
LoveLounge/
├── ManaGement/
│   ├── backend/                 # 后端项目
│   │   ├── src/main/java/com/lovelonge/
│   │   │   ├── common/          # 公共类
│   │   │   ├── config/          # 配置类
│   │   │   ├── controller/      # 控制器
│   │   │   ├── dto/             # 数据传输对象
│   │   │   ├── entity/          # 实体类
│   │   │   ├── exception/       # 异常处理
│   │   │   ├── mapper/          # MyBatis Mapper
│   │   │   ├── security/        # 安全认证
│   │   │   ├── service/         # 业务层
│   │   │   └── vo/              # 视图对象
│   │   ├── src/main/resources/
│   │   │   ├── mapper/          # MyBatis XML
│   │   │   ├── sql/             # SQL 脚本
│   │   │   └── application*.yml # 配置文件
│   │   └── pom.xml
│   │
│   └── frontend/                # 前端项目
│       ├── src/
│       │   ├── api/             # API 接口
│       │   ├── assets/          # 静态资源
│       │   ├── layouts/         # 布局组件
│       │   ├── router/          # 路由配置
│       │   ├── stores/          # 状态管理
│       │   ├── styles/          # 样式文件
│       │   ├── types/           # 类型定义
│       │   ├── utils/           # 工具函数
│       │   └── views/           # 页面视图
│       ├── package.json
│       └── vite.config.ts
│
└── MiniProgram/                 # 小程序项目
    ├── pages/
    ├── components/
    └── app.json
```

## 快速开始

### 环境要求

- JDK 25 (with Preview Features)
- Node.js 18+
- MySQL 8.x
- Redis 7.x

### 1. 数据库初始化

```bash
# 创建数据库
mysql -u root -p
CREATE DATABASE lovelonge DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 执行 SQL 脚本
mysql -u root -p lovelonge < ManaGement/backend/src/main/resources/sql/schema.sql
mysql -u root -p lovelonge < ManaGement/backend/src/main/resources/sql/data.sql
```

### 2. 启动后端

```bash
cd ManaGement/backend

# 修改配置文件中的数据库和 Redis 连接信息
# 编辑 src/main/resources/application-dev.yml

# 启动项目
mvn spring-boot:run

# 或者使用 IDE 运行 LoveLongeApplication.java
```

后端启动后访问：
- API 地址: http://localhost:8080
- API 文档: http://localhost:8080/doc.html

### 3. 启动前端

```bash
cd ManaGement/frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端启动后访问: http://localhost:5173

### 4. 小程序开发

1. 下载并安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 导入 `MiniProgram` 目录
3. 编译并预览

## 功能模块

### 用户管理
- 用户列表：增删改查、密码重置
- 角色管理：角色配置、权限分配
- 菜单管理：菜单树维护、权限配置

### 内容管理
- 文章管理：撰写、发布、置顶
- 分类管理：树形分类管理
- 标签管理：标签配置
- 文件管理：文件上传、管理

### 系统设置
- 系统配置：站点参数配置
- 数据字典：字典类型、字典数据
- 操作日志：操作记录查询

## 默认账号

- 用户名: `admin`
- 密码: `admin123`

## 开发指南

### 后端开发

1. 新增实体类 `entity/XxxEntity.java`
2. 新增 Mapper `mapper/XxxMapper.java`
3. 新增 Service `service/XxxService.java` 和实现类
4. 新增 Controller `controller/XxxController.java`

### 前端开发

1. 新增 API `api/xxx.ts`
2. 新增页面 `views/xxx/index.vue`
3. 配置路由 `router/index.ts`

## License

MIT License
