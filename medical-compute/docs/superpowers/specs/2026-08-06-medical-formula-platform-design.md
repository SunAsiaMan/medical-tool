# 医学公式计算平台 — 需求分析与设计文档

## 项目概述

开发一个医学公式计算平台，包含：
- **管理后台**：运营团队维护医学公式（CRUD、可视化编辑计算规则、发布管理、用户管理、审计日志）
- **H5 端**：医生/护士浏览分类、搜索公式、输入参数计算、查看结果与历史记录

---

## 一、整体架构

采用 **前后端分离 + 模块化后端**（monorepo 组织），预留多租户扩展能力。

```
┌──────────────────────────────────────────┐
│               Nginx / CDN                │
├──────────┬──────────┬────────────────────┤
│  Admin   │   H5     │    API Gateway     │
│ (Vue 3)  │ (Vue 3)  │    (NestJS)        │
│ SPA      │ Mobile   ├────────────────────┤
│          │ First    │   Auth Service     │
│          │          │   Formula Engine   │
│          │          │   Content Mgmt     │
│          │          │   Audit Service    │
└──────────┴──────────┴────────────────────┘
                        │
                   ┌────┴────┐
                   │   DB    │
                   │(PostgreSQL)│
                   └─────────┘
```

---

## 二、技术选型

| 层 | 技术 | 说明 |
|---|---|---|
| H5 端 | Vue 3 + Vite + Vant UI | 移动端组件库 |
| 管理后台 | Vue 3 + Vite + Element Plus | 后台组件库 |
| 后端 | Node.js + NestJS | 模块化架构 |
| 数据库 | PostgreSQL | JSONB 存公式配置 |
| 缓存 | Redis | 热点公式/会话 |
| ORM | TypeORM | |
| 可视化编辑器 | 自研（SVG/Canvas 节点图） | |
| 部署 | Docker + Nginx | |
| 代码组织 | pnpm monorepo | |

### 项目结构

```
medical-compute/
├── packages/
│   ├── shared/          # 共享类型、常量、工具
│   ├── admin/           # 管理后台 (Vue 3 + Element Plus)
│   ├── h5/              # H5 端 (Vue 3 + Vant)
│   └── server/          # NestJS 后端
│       ├── auth/        # 鉴权模块
│       ├── category/    # 分类管理
│       ├── formula/     # 公式管理 + 公式引擎
│       ├── audit/       # 审计日志
│       └── user/        # 用户管理
├── docker-compose.yml
└── docs/
```

---

## 三、数据库设计（遵循 PostgreSQL 建表规范）

> 设计依据：`docs/rules/PostgreSQL数据库建表规范.md`
> Schema 划分：`public`（正式业务表）、`audit`（审计日志）

### 3.1 表清单

| 表名 | Schema | 说明 |
|------|--------|------|
| `biz_category` | public | 公式分类 |
| `biz_formula` | public | 医学公式 |
| `biz_formula_version` | public | 公式版本历史 |
| `biz_calculation_history` | public | 用户计算记录 |
| `sys_user` | public | 系统用户 |
| `sys_role` | public | 角色定义 |
| `sys_user_role` | public | 用户-角色关联 |
| `sys_menu` | public | 菜单/权限资源 |
| `sys_role_menu` | public | 角色-菜单关联 |
| `audit_operation_log` | audit | 审计操作日志 |
| `audit_data_change` | audit | 数据变更记录 |

### 3.2 biz_category — 公式分类

```sql
create table biz_category (
    category_id uuid not null default uuid_generate_v4(),
    tenant_id uuid not null,
    category_name varchar(100) not null,
    icon varchar(64),
    sort_no integer not null default 0,
    status smallint not null default 0,
    create_time timestamp not null default current_timestamp,
    create_by uuid,
    update_time timestamp,
    update_by uuid,
    remark varchar(500),
    del_flag smallint not null default 0,
    constraint pk_biz_category primary key (category_id),
    constraint ck_biz_category_status check (status in (0, 1)),
    constraint ck_biz_category_del_flag check (del_flag in (0, 1))
);

comment on table biz_category is '公式分类';
comment on column biz_category.category_id is '分类ID';
comment on column biz_category.tenant_id is '租户ID';
comment on column biz_category.category_name is '分类名称';
comment on column biz_category.icon is '图标标识';
comment on column biz_category.sort_no is '排序号';
comment on column biz_category.status is '状态：0 启用，1 停用';
comment on column biz_category.create_time is '创建时间';
comment on column biz_category.create_by is '创建人ID';
comment on column biz_category.update_time is '更新时间';
comment on column biz_category.update_by is '更新人ID';
comment on column biz_category.remark is '备注';
comment on column biz_category.del_flag is '删除标识：0 正常，1 已删除';

create index idx_biz_category_tenant_id on biz_category (tenant_id);
create index idx_biz_category_status on biz_category (status);
```

### 3.3 biz_formula — 医学公式

```sql
create table biz_formula (
    formula_id uuid not null default uuid_generate_v4(),
    category_id uuid not null,
    tenant_id uuid not null,
    formula_name varchar(255) not null,
    description varchar(1000),
    icon varchar(64),
    reference_text text,
    status smallint not null default 0,
    published_version_id uuid,
    formula_config_json jsonb,
    display_config_json jsonb,
    create_time timestamp not null default current_timestamp,
    create_by uuid,
    update_time timestamp,
    update_by uuid,
    remark varchar(500),
    del_flag smallint not null default 0,
    constraint pk_biz_formula primary key (formula_id),
    constraint fk_biz_formula_biz_category_category_id foreign key (category_id) references biz_category(category_id),
    constraint ck_biz_formula_status check (status in (0, 1, 2, 3)),
    constraint ck_biz_formula_del_flag check (del_flag in (0, 1))
);

comment on table biz_formula is '医学公式';
comment on column biz_formula.formula_id is '公式ID';
comment on column biz_formula.category_id is '所属分类ID';
comment on column biz_formula.tenant_id is '租户ID';
comment on column biz_formula.formula_name is '公式名称';
comment on column biz_formula.description is '公式说明';
comment on column biz_formula.icon is '图标标识';
comment on column biz_formula.reference_text is '参考文献/出处';
comment on column biz_formula.status is '状态：0 草稿，1 待审核，2 已发布，3 已下线';
comment on column biz_formula.published_version_id is '当前发布版本ID，指向 biz_formula_version.version_id';
comment on column biz_formula.formula_config_json is '公式计算配置，JSON结构：{inputs:[{key,label,type,unit,required,range,defaultValue,placeholder}], nodes:[{id,type,config,connections}], outputs:[{key,label,type,unit,ranges,interpretation}]}';
comment on column biz_formula.display_config_json is '展示配置，JSON结构：{resultLayout,charts,colors,recommendations}';
comment on column biz_formula.create_time is '创建时间';
comment on column biz_formula.create_by is '创建人ID';
comment on column biz_formula.update_time is '更新时间';
comment on column biz_formula.update_by is '更新人ID';
comment on column biz_formula.remark is '备注';
comment on column biz_formula.del_flag is '删除标识：0 正常，1 已删除';

create index idx_biz_formula_category_id on biz_formula (category_id);
create index idx_biz_formula_tenant_id on biz_formula (tenant_id);
create index idx_biz_formula_status on biz_formula (status);
create index idx_biz_formula_published_version_id on biz_formula (published_version_id);
```

### 3.4 biz_formula_version — 公式版本历史

```sql
create table biz_formula_version (
    version_id uuid not null default uuid_generate_v4(),
    formula_id uuid not null,
    tenant_id uuid not null,
    version_no integer not null,
    formula_config_json jsonb not null,
    display_config_json jsonb,
    change_description varchar(1000),
    create_time timestamp not null default current_timestamp,
    create_by uuid,
    remark varchar(500),
    constraint pk_biz_formula_version primary key (version_id),
    constraint fk_biz_formula_version_biz_formula_formula_id foreign key (formula_id) references biz_formula(formula_id),
    constraint ck_biz_formula_version_version_no check (version_no > 0)
);

comment on table biz_formula_version is '公式版本历史';
comment on column biz_formula_version.version_id is '版本ID';
comment on column biz_formula_version.formula_id is '公式ID';
comment on column biz_formula_version.tenant_id is '租户ID';
comment on column biz_formula_version.version_no is '版本号';
comment on column biz_formula_version.formula_config_json is '公式计算配置快照';
comment on column biz_formula_version.display_config_json is '展示配置快照';
comment on column biz_formula_version.change_description is '变更说明';
comment on column biz_formula_version.create_time is '创建时间';
comment on column biz_formula_version.create_by is '创建人ID';
comment on column biz_formula_version.remark is '备注';

create index idx_biz_formula_version_formula_id on biz_formula_version (formula_id);
```

### 3.5 biz_calculation_history — 用户计算记录

```sql
create table biz_calculation_history (
    history_id uuid not null default uuid_generate_v4(),
    user_id uuid not null,
    formula_id uuid not null,
    tenant_id uuid not null,
    input_data_json jsonb not null,
    output_data_json jsonb not null,
    create_time timestamp not null default current_timestamp,
    constraint pk_biz_calculation_history primary key (history_id)
);

comment on table biz_calculation_history is '用户计算记录';
comment on column biz_calculation_history.history_id is '记录ID';
comment on column biz_calculation_history.user_id is '用户ID';
comment on column biz_calculation_history.formula_id is '公式ID';
comment on column biz_calculation_history.tenant_id is '租户ID';
comment on column biz_calculation_history.input_data_json is '输入参数，JSON结构：{key:value}，如{"age":45,"gender":"male","creatinine":1.2}';
comment on column biz_calculation_history.output_data_json is '计算结果，JSON结构：{key:{value,label,unit,rangeLabel}}';
comment on column biz_calculation_history.create_time is '计算时间';

create index idx_biz_calculation_history_user_id on biz_calculation_history (user_id);
create index idx_biz_calculation_history_create_time on biz_calculation_history (create_time);
```

> 注：`biz_calculation_history` 表按 `create_time` 月分区，数据增长较快需提前规划分区策略。

### 3.6 sys_user — 系统用户

```sql
create table sys_user (
    user_id uuid not null default uuid_generate_v4(),
    tenant_id uuid not null,
    username varchar(64) not null,
    password_hash varchar(255) not null,
    real_name varchar(100),
    mobile varchar(20),
    email varchar(255),
    user_type smallint not null default 0,
    status smallint not null default 0,
    last_login_time timestamp,
    create_time timestamp not null default current_timestamp,
    create_by uuid,
    update_time timestamp,
    update_by uuid,
    remark varchar(500),
    del_flag smallint not null default 0,
    constraint pk_sys_user primary key (user_id),
    constraint uk_sys_user_tenant_id_username unique (tenant_id, username),
    constraint ck_sys_user_user_type check (user_type in (0, 1, 2, 3, 4, 5)),
    constraint ck_sys_user_status check (status in (0, 1)),
    constraint ck_sys_user_del_flag check (del_flag in (0, 1))
);

comment on table sys_user is '系统用户';
comment on column sys_user.user_id is '用户ID';
comment on column sys_user.tenant_id is '租户ID';
comment on column sys_user.username is '用户名';
comment on column sys_user.password_hash is '密码哈希';
comment on column sys_user.real_name is '真实姓名';
comment on column sys_user.mobile is '手机号';
comment on column sys_user.email is '邮箱';
comment on column sys_user.user_type is '用户类型：0 医生，1 护士，2 内容编辑，3 内容管理员，4 系统管理员，5 审计人员';
comment on column sys_user.status is '状态：0 正常，1 停用';
comment on column sys_user.last_login_time is '最后登录时间';
comment on column sys_user.create_time is '创建时间';
comment on column sys_user.create_by is '创建人ID';
comment on column sys_user.update_time is '更新时间';
comment on column sys_user.update_by is '更新人ID';
comment on column sys_user.remark is '备注';
comment on column sys_user.del_flag is '删除标识：0 正常，1 已删除';

create index idx_sys_user_tenant_id on sys_user (tenant_id);
create index idx_sys_user_mobile on sys_user (mobile);
```

### 3.7 sys_role — 角色定义

```sql
create table sys_role (
    role_id uuid not null default uuid_generate_v4(),
    tenant_id uuid not null,
    role_name varchar(100) not null,
    role_code varchar(64) not null,
    status smallint not null default 0,
    create_time timestamp not null default current_timestamp,
    create_by uuid,
    update_time timestamp,
    update_by uuid,
    remark varchar(500),
    del_flag smallint not null default 0,
    constraint pk_sys_role primary key (role_id),
    constraint uk_sys_role_tenant_id_role_code unique (tenant_id, role_code),
    constraint ck_sys_role_status check (status in (0, 1)),
    constraint ck_sys_role_del_flag check (del_flag in (0, 1))
);

comment on table sys_role is '角色定义';
comment on column sys_role.role_id is '角色ID';
comment on column sys_role.tenant_id is '租户ID';
comment on column sys_role.role_name is '角色名称';
comment on column sys_role.role_code is '角色编码';
comment on column sys_role.status is '状态：0 正常，1 停用';
comment on column sys_role.create_time is '创建时间';
comment on column sys_role.create_by is '创建人ID';
comment on column sys_role.update_time is '更新时间';
comment on column sys_role.update_by is '更新人ID';
comment on column sys_role.remark is '备注';
comment on column sys_role.del_flag is '删除标识：0 正常，1 已删除';

create index idx_sys_role_tenant_id on sys_role (tenant_id);
```

### 3.8 sys_user_role — 用户-角色关联

```sql
create table sys_user_role (
    user_id uuid not null,
    role_id uuid not null,
    constraint pk_sys_user_role primary key (user_id, role_id),
    constraint uk_sys_user_role_user_id_role_id unique (user_id, role_id)
);

comment on table sys_user_role is '用户-角色关联';
comment on column sys_user_role.user_id is '用户ID';
comment on column sys_user_role.role_id is '角色ID';

create index idx_sys_user_role_role_id on sys_user_role (role_id);
```

### 3.9 audit_operation_log — 审计操作日志（audit schema）

```sql
create table audit.audit_operation_log (
    log_id uuid not null default uuid_generate_v4(),
    tenant_id uuid not null,
    user_id uuid,
    username varchar(64),
    operation_type varchar(64) not null,
    target_type varchar(64),
    target_id uuid,
    target_name varchar(255),
    request_method varchar(10),
    request_url varchar(500),
    request_params text,
    ip_address varchar(64),
    user_agent varchar(500),
    execution_time_ms integer,
    result_status smallint not null default 0,
    error_message text,
    create_time timestamp not null default current_timestamp,
    constraint pk_audit_operation_log primary key (log_id)
);

comment on table audit.audit_operation_log is '审计操作日志';
comment on column audit.audit_operation_log.log_id is '日志ID';
comment on column audit.audit_operation_log.tenant_id is '租户ID';
comment on column audit.audit_operation_log.user_id is '操作人ID';
comment on column audit.audit_operation_log.username is '操作人用户名';
comment on column audit.audit_operation_log.operation_type is '操作类型：CREATE/UPDATE/DELETE/PUBLISH/SUBMIT_REVIEW/LOGIN/EXPORT';
comment on column audit.audit_operation_log.target_type is '操作对象类型：CATEGORY/FORMULA/VERSION/USER/ROLE';
comment on column audit.audit_operation_log.target_id is '操作对象ID';
comment on column audit.audit_operation_log.target_name is '操作对象名称';
comment on column audit.audit_operation_log.request_method is '请求方法';
comment on column audit.audit_operation_log.request_url is '请求URL';
comment on column audit.audit_operation_log.request_params is '请求参数（脱敏后）';
comment on column audit.audit_operation_log.ip_address is '客户端IP';
comment on column audit.audit_operation_log.user_agent is '客户端标识';
comment on column audit.audit_operation_log.execution_time_ms is '执行耗时(ms)';
comment on column audit.audit_operation_log.result_status is '结果状态：0 成功，1 失败';
comment on column audit.audit_operation_log.error_message is '错误信息';
comment on column audit.audit_operation_log.create_time is '操作时间';

create index idx_audit_operation_log_tenant_id on audit.audit_operation_log (tenant_id);
create index idx_audit_operation_log_user_id on audit.audit_operation_log (user_id);
create index idx_audit_operation_log_create_time on audit.audit_operation_log (create_time);
create index idx_audit_operation_log_operation_type on audit.audit_operation_log (operation_type);
```

### 3.10 audit_data_change — 数据变更记录（audit schema）

```sql
create table audit.audit_data_change (
    change_id uuid not null default uuid_generate_v4(),
    log_id uuid,
    tenant_id uuid not null,
    target_type varchar(64) not null,
    target_id uuid not null,
    field_name varchar(100),
    old_value text,
    new_value text,
    create_time timestamp not null default current_timestamp,
    constraint pk_audit_data_change primary key (change_id)
);

comment on table audit.audit_data_change is '数据变更记录';
comment on column audit.audit_data_change.change_id is '变更ID';
comment on column audit.audit_data_change.log_id is '关联操作日志ID';
comment on column audit.audit_data_change.tenant_id is '租户ID';
comment on column audit.audit_data_change.target_type is '变更对象类型';
comment on column audit.audit_data_change.target_id is '变更对象ID';
comment on column audit.audit_data_change.field_name is '变更字段名';
comment on column audit.audit_data_change.old_value is '变更前值';
comment on column audit.audit_data_change.new_value is '变更后值';
comment on column audit.audit_data_change.create_time is '变更时间';

create index idx_audit_data_change_log_id on audit.audit_data_change (log_id);
create index idx_audit_data_change_target_id on audit.audit_data_change (target_id);
```

### 3.11 公式配置 JSON 结构说明（formula_config_json）

```json
{
  "inputs": [
    {
      "key": "age",
      "label": "年龄",
      "type": "number",
      "unit": "岁",
      "required": true,
      "range": { "min": 0, "max": 150 },
      "defaultValue": null,
      "placeholder": "请输入年龄"
    },
    {
      "key": "gender",
      "label": "性别",
      "type": "enum",
      "options": [
        { "label": "男", "value": "male" },
        { "label": "女", "value": "female" }
      ],
      "required": true
    },
    {
      "key": "creatinine",
      "label": "血清肌酐",
      "type": "number",
      "unit": "mg/dL",
      "required": true,
      "range": { "min": 0.1, "max": 30 },
      "unitOptions": [
        { "label": "mg/dL", "value": "mgdl", "factor": 1 },
        { "label": "μmol/L", "value": "umoll", "factor": 88.4 }
      ]
    }
  ],
  "nodes": [
    {
      "id": "node_001",
      "type": "operation",
      "config": {
        "expression": "(140 - $age) * $weight / ($creatinine * 72)",
        "description": "Cockcroft-Gault 公式"
      },
      "connections": [
        { "fromInput": "age", "toParam": "$age" },
        { "fromInput": "weight", "toParam": "$weight" },
        { "fromInput": "creatinine", "toParam": "$creatinine" }
      ]
    },
    {
      "id": "node_002",
      "type": "condition",
      "config": {
        "condition": "$gender == 'female'",
        "trueExpr": "$node_001 * 0.85",
        "falseExpr": "$node_001"
      },
      "connections": [
        { "fromNode": "node_001", "toParam": "$node_001" },
        { "fromInput": "gender", "toParam": "$gender" }
      ]
    }
  ],
  "outputs": [
    {
      "key": "ccr",
      "label": "肌酐清除率 (Ccr)",
      "type": "number",
      "unit": "mL/min",
      "computedBy": "node_002",
      "ranges": [
        { "min": 90, "label": "正常", "color": "green" },
        { "min": 60, "max": 89, "label": "轻度下降", "color": "yellow" },
        { "min": 30, "max": 59, "label": "中度下降", "color": "orange" },
        { "min": 0, "max": 29, "label": "重度下降", "color": "red" }
      ],
      "interpretation": "肌酐清除率用于评估肾小球滤过功能..."
    }
  ]
}
```

### 3.12 关键设计决策

1. **公式配置 JSONB 存储**：可视化节点树是半结构化数据，JSONB 天然支持索引和查询
2. **版本化发布**：修改产生新版本行（biz_formula_version），发布切换 formula.published_version_id 指针
3. **输出支持多结果**：outputs 为数组，支持评分 + 分期等多个结果同时展示
4. **预留多租户**：所有业务表包含 `tenant_id`，唯一约束含租户维度
5. **软删除**：核心业务表使用 `del_flag`，避免误删数据
6. **审计双表设计**：`audit_operation_log` 记录操作行为，`audit_data_change` 记录字段级变更前后值

---

## 四、H5 端设计

### 页面路由

```
/                          → 首页
                              搜索框
                              一级分类列表（纵向排列，含图标）
                              点击 → /category/:id

/category/:id              → 公式列表页
                              顶部：分类名 + 返回 + 搜索
                              公式卡片列表（图标 + 名称 + 描述 + 分类标签）
                              点击 → /formula/:id

/formula/:id               → 公式计算页
                              公式名称 + 描述 + 参考文献
                              输入区域（动态表单，由 inputs 驱动）
                                文本输入 / 下拉选择 / 单选多选 / 单位切换
                              [计算] 按钮
                              结果区域（动态渲染，由 outputs 驱动）
                                多数值纵向排列 + 参考范围 + 颜色指示
                                临床解读文案
                                相关公式推荐

/history                   → 历史计算记录
                              按时间倒序
                              点击可查看详情
```

### 交互要点

- **离线计算**：计算逻辑编译为 JS 函数在前端本地执行，弱网可用
- **输入校验**：根据 inputs 定义的 range/required/type 做实时前端校验
- **结果分享**：生成卡片可转发

---

## 五、管理后台设计

### 页面菜单

```
📊 工作台         — 统计数据、最近操作概览
📁 分类管理        — 一级分类 CRUD + 排序
📝 公式管理        — 公式列表 + 可视化编辑器
📋 发布管理        — 待审核 / 已发布 / 历史版本
👤 用户管理        — 账号管理 + 角色分配
📜 审计日志        — 操作记录查询与导出
⚙️  系统设置        — 基础配置
```

### 公式编辑器（核心页面）

```
┌────────────────────┐  ┌──────────────────────────────┐
│  节点面板（可拖拽）   │  │                              │
│                    │  │     画布区域                   │
│  [输入变量]         │  │                              │
│  [常量]            │  │  [输入1] ──→ [运算] ──→ [输出] │
│  [运算符]          │  │                              │
│  [条件分支]        │  │                              │
│  [查表映射]        │  ├──────────────────────────────┤
│  [评分累加]        │  │  [输入定义] [画布] [输出定义]    │  ← Tab
│  [输出结果]        │  │                              │
│                    │  │  选中节点 → 右侧属性面板配置     │
└────────────────────┘  └──────────────────────────────┘
```

### 节点类型

| 节点类型 | 说明 | 示例 |
|----------|------|------|
| 输入节点 | 用户填写字段 | 年龄、性别、肌酐值 |
| 常量节点 | 固定值 | 0.85（女性校正系数） |
| 运算符节点 | 加减乘除幂 | (140-age) / creatinine |
| 条件分支 | if/else | if gender=='女' → ×0.85 |
| 评分累加 | 多题求和 | GCS 睁眼+语言+运动 |
| 查表节点 | 输入映射输出 | PaO2 → SOFA 分值 |
| 输出节点 | 最终结果 | eGFR = 89.2 |

---

## 六、权限模型

### 角色定义

| 角色 | 职责 |
|------|------|
| super_admin | 系统管理员（用户管理、系统配置） |
| content_admin | 内容管理员（公式 CRUD、分类管理、发布审核） |
| content_editor | 公式编辑者（编辑公式配置，不可直接发布） |
| auditor | 审计人员（查看审计日志） |
| doctor / nurse | 终端用户（H5 使用计算、查看历史记录） |

### 权限矩阵

| 操作 | super_admin | content_admin | content_editor | auditor | doctor |
|------|:--:|:--:|:--:|:--:|:--:|
| 查看公式列表(H5) | ✅ | ✅ | ✅ | ❌ | ✅ |
| 使用公式计算 | ✅ | ✅ | ✅ | ❌ | ✅ |
| 查看历史记录 | ✅ | ✅ | ✅ | ❌ | ✅(自己) |
| 创建/编辑公式 | ✅ | ✅ | ✅ | ❌ | ❌ |
| 发布公式 | ✅ | ✅ | ❌ | ❌ | ❌ |
| 管理分类 | ✅ | ✅ | ❌ | ❌ | ❌ |
| 用户管理 | ✅ | ❌ | ❌ | ❌ | ❌ |
| 查看审计日志 | ✅ | ❌ | ❌ | ✅ | ❌ |

### 发布流程

```
editor → 保存草稿(新版本) → 提交审核
       → admin 审核 → 发布(切换 published_version_id)
       → 清除缓存 → 审计日志记录
```

---

## 七、核心数据流

### H5 计算流程

```
H5 GET /api/formula/:id → Server 返回 FormulaConfig
                       → 前端纯本地执行计算（离线可用）
                       → POST /api/history 存储记录
```

### 管理后台发布流程

```
保存草稿 → 提交审核 → 管理员审核 → 发布
→ published_version_id 更新
→ 清除 Redis/CDN 缓存
```

---

## 八、合规要求

- **数据加密**：传输层 TLS，存储层敏感字段 AES 加密
- **审计日志**：所有管理操作 + 数据变更记录（谁、何时、做了什么、变更前后）
- **访问控制**：JWT + RBAC，API 级别鉴权
- **数据备份**：PostgreSQL 定时备份
- **日志保留**：审计日志至少保留 1 年，支持导出
- **等保二级+**：满足基本安全要求

---

## 九、MVP 一期范围

包含完整闭环：
1. 管理后台基础框架 + 分类管理 + 公式 CRUD
2. 可视化公式编辑器（一期用表达式 + 模板配置，二期升级拖拽画布）
3. H5 端首页 + 分类浏览 + 公式计算 + 历史记录
4. 用户系统（登录/注册/角色权限）
5. 审计日志基础记录

---

## 十、验证计划

1. **后端 API**：编写 NestJS e2e 测试覆盖核心接口（分类 CRUD、公式 CRUD、发布流程、计算执行）
2. **公式引擎**：选 3-5 个典型公式（评分量表类、数值计算类、条件分支类）编写单元测试验证计算正确性
3. **H5 端**：手动测试完整用户流程：浏览分类 → 搜索公式 → 输入参数 → 计算结果 → 查看历史
4. **管理后台**：手动测试：创建分类 → 新建公式 → 配置输入输出 → 保存草稿 → 提交审核 → 发布 → H5 端验证已发布公式
5. **权限验证**：切换不同角色账号，验证权限矩阵是否正确生效
6. **合规检查**：验证审计日志记录完整性、敏感数据加密
