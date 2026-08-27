# Medical Formula Platform — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a medical formula calculation platform with admin backend (Vue 3 + Element Plus) for managing formulas and H5 frontend (Vue 3 + Vant) for doctors/nurses to browse and calculate.

**Architecture:** pnpm monorepo with 4 packages — `shared` (types/constants), `server` (NestJS + TypeORM + PostgreSQL), `admin` (Vue 3 SPA), `h5` (Vue 3 mobile-first). Backend modules: auth (JWT + RBAC), category, formula (with versioned config + expression engine), audit, user. Frontend communicates via REST API, H5 executes formula calculations locally for offline support.

**Tech Stack:** pnpm workspaces, TypeScript, NestJS, TypeORM, PostgreSQL, Redis, Vue 3, Vite, Element Plus, Vant UI, JWT (passport-jwt), bcrypt

## Global Constraints

- All DB tables/columns follow `docs/rules/PostgreSQL数据库建表规范.md`: lowercase snake_case, `table_id` PK pattern, `smallint` for status, `jsonb` for JSON, `create_time`/`update_time`/`create_by`/`update_by`/`remark`/`del_flag` universal fields, `tenant_id` on all business tables
- API prefix: `/api/v1`
- JWT token in `Authorization: Bearer <token>` header
- Soft delete via `del_flag` (0=normal, 1=deleted)
- Formula status: 0=draft, 1=pending_review, 2=published, 3=offline
- User types: 0=doctor, 1=nurse, 2=content_editor, 3=content_admin, 4=super_admin, 5=auditor
- Node.js >= 18, pnpm >= 8
- All code in TypeScript strict mode

---

## Phase 1: Project Scaffolding

### Task 1: Root Monorepo Setup

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `.eslintrc.cjs`
- Create: `.prettierrc`
- Create: `.gitignore`
- Create: `.nvmrc`

**Interfaces:**
- Produces: Root `package.json` with workspace scripts (`dev`, `build`, `lint`, `test`), shared devDependencies (typescript, eslint, prettier). `pnpm-workspace.yaml` defining `packages/*`. `tsconfig.base.json` with strict mode, ES2022 target, decorators enabled.

- [ ] **Step 1: Initialize root package.json**

```bash
cd /Users/sunyanan/workspace/medical-compute
pnpm init
```

- [ ] **Step 2: Write pnpm-workspace.yaml**

```yaml
packages:
  - 'packages/*'
```

- [ ] **Step 3: Write tsconfig.base.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true
  }
}
```

- [ ] **Step 4: Write .gitignore**

```
node_modules/
dist/
.env
*.log
.DS_Store
coverage/
.turbo/
```

- [ ] **Step 5: Write .nvmrc**

```
18
```

- [ ] **Step 6: Write .prettierrc**

```json
{
  "semi": true,
  "singleQuote": true,
  "trailingComma": "all",
  "printWidth": 120,
  "tabWidth": 2
}
```

- [ ] **Step 7: Add devDependencies and scripts to root package.json**

```bash
pnpm add -D -w typescript @types/node eslint prettier eslint-config-prettier @typescript-eslint/parser @typescript-eslint/eslint-plugin
```

- [ ] **Step 8: Verify**

```bash
pnpm -r list --depth=0
# Should show no packages yet, but root dependencies installed
```

---

### Task 2: Shared Package Setup

**Files:**
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/index.ts`
- Create: `packages/shared/src/types/category.ts`
- Create: `packages/shared/src/types/formula.ts`
- Create: `packages/shared/src/types/user.ts`
- Create: `packages/shared/src/types/audit.ts`
- Create: `packages/shared/src/types/common.ts`
- Create: `packages/shared/src/constants/index.ts`

**Interfaces:**
- Produces: `@medical-compute/shared` package exporting all types and constants. Types include: `ICategory`, `IFormula`, `IFormulaConfig`, `IFormulaInput`, `IFormulaNode`, `IFormulaOutput`, `IFormulaVersion`, `ICalculationHistory`, `IUser`, `IRole`, `IAuditOperationLog`, `IDataChange`. Constants: `FORMULA_STATUS`, `USER_TYPE`, `OPERATION_TYPE`, `TARGET_TYPE`.

- [ ] **Step 1: Write packages/shared/package.json**

```json
{
  "name": "@medical-compute/shared",
  "version": "0.0.1",
  "main": "src/index.ts",
  "types": "src/index.ts",
  "scripts": {
    "build": "tsc",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "typescript": "^5.3.0"
  }
}
```

- [ ] **Step 2: Write packages/shared/tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Write types/common.ts**

```typescript
export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}
```

- [ ] **Step 4: Write types/category.ts**

```typescript
export interface ICategory {
  category_id: string;
  tenant_id: string;
  category_name: string;
  icon: string | null;
  sort_no: number;
  status: number; // 0=active, 1=inactive
  create_time: string;
  create_by: string | null;
  update_time: string | null;
  update_by: string | null;
  remark: string | null;
  del_flag: number;
}
```

- [ ] **Step 5: Write types/formula.ts**

```typescript
export interface IFormulaInput {
  key: string;
  label: string;
  type: 'number' | 'enum' | 'boolean' | 'string';
  unit?: string;
  required: boolean;
  range?: { min: number; max: number };
  defaultValue?: unknown;
  placeholder?: string;
  options?: Array<{ label: string; value: string | number }>;
  unitOptions?: Array<{ label: string; value: string; factor: number }>;
}

export interface IFormulaNode {
  id: string;
  type: 'input' | 'constant' | 'operation' | 'condition' | 'score_sum' | 'lookup' | 'output';
  config: Record<string, unknown>;
  connections: Array<{ fromInput?: string; fromNode?: string; toParam: string }>;
}

export interface IFormulaOutput {
  key: string;
  label: string;
  type: 'number' | 'enum' | 'string';
  unit?: string;
  computedBy: string; // node id
  ranges?: Array<{ min?: number; max?: number; label: string; color: string }>;
  interpretation?: string;
}

export interface IFormulaConfig {
  inputs: IFormulaInput[];
  nodes: IFormulaNode[];
  outputs: IFormulaOutput[];
}

export interface IFormula {
  formula_id: string;
  category_id: string;
  tenant_id: string;
  formula_name: string;
  description: string | null;
  icon: string | null;
  reference_text: string | null;
  status: number; // 0=draft, 1=pending_review, 2=published, 3=offline
  published_version_id: string | null;
  formula_config_json: IFormulaConfig | null;
  display_config_json: Record<string, unknown> | null;
  create_time: string;
  create_by: string | null;
  update_time: string | null;
  update_by: string | null;
  remark: string | null;
  del_flag: number;
}

export interface IFormulaVersion {
  version_id: string;
  formula_id: string;
  tenant_id: string;
  version_no: number;
  formula_config_json: IFormulaConfig;
  display_config_json: Record<string, unknown> | null;
  change_description: string | null;
  create_time: string;
  create_by: string | null;
  remark: string | null;
}

export interface ICalculationHistory {
  history_id: string;
  user_id: string;
  formula_id: string;
  tenant_id: string;
  input_data_json: Record<string, unknown>;
  output_data_json: Record<string, unknown>;
  create_time: string;
}
```

- [ ] **Step 6: Write types/user.ts**

```typescript
export interface IUser {
  user_id: string;
  tenant_id: string;
  username: string;
  real_name: string | null;
  mobile: string | null;
  email: string | null;
  user_type: number; // 0=doctor, 1=nurse, 2=content_editor, 3=content_admin, 4=super_admin, 5=auditor
  status: number; // 0=active, 1=disabled
  last_login_time: string | null;
  create_time: string;
  create_by: string | null;
  update_time: string | null;
  update_by: string | null;
  remark: string | null;
  del_flag: number;
}

export interface IRole {
  role_id: string;
  tenant_id: string;
  role_name: string;
  role_code: string;
  status: number;
  create_time: string;
  create_by: string | null;
  update_time: string | null;
  update_by: string | null;
  remark: string | null;
  del_flag: number;
}
```

- [ ] **Step 7: Write types/audit.ts**

```typescript
export interface IAuditOperationLog {
  log_id: string;
  tenant_id: string;
  user_id: string | null;
  username: string | null;
  operation_type: string;
  target_type: string | null;
  target_id: string | null;
  target_name: string | null;
  request_method: string | null;
  request_url: string | null;
  request_params: string | null;
  ip_address: string | null;
  user_agent: string | null;
  execution_time_ms: number | null;
  result_status: number;
  error_message: string | null;
  create_time: string;
}

export interface IDataChange {
  change_id: string;
  log_id: string | null;
  tenant_id: string;
  target_type: string;
  target_id: string;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  create_time: string;
}
```

- [ ] **Step 8: Write constants/index.ts**

```typescript
export const FORMULA_STATUS = {
  DRAFT: 0,
  PENDING_REVIEW: 1,
  PUBLISHED: 2,
  OFFLINE: 3,
} as const;

export const USER_TYPE = {
  DOCTOR: 0,
  NURSE: 1,
  CONTENT_EDITOR: 2,
  CONTENT_ADMIN: 3,
  SUPER_ADMIN: 4,
  AUDITOR: 5,
} as const;

export const ROLE_CODE = {
  SUPER_ADMIN: 'super_admin',
  CONTENT_ADMIN: 'content_admin',
  CONTENT_EDITOR: 'content_editor',
  AUDITOR: 'auditor',
  DOCTOR: 'doctor',
} as const;

export const OPERATION_TYPE = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  PUBLISH: 'PUBLISH',
  SUBMIT_REVIEW: 'SUBMIT_REVIEW',
  LOGIN: 'LOGIN',
  EXPORT: 'EXPORT',
} as const;

export const TARGET_TYPE = {
  CATEGORY: 'CATEGORY',
  FORMULA: 'FORMULA',
  VERSION: 'VERSION',
  USER: 'USER',
  ROLE: 'ROLE',
} as const;

export const ROLES_KEY = 'roles';
```

- [ ] **Step 9: Write src/index.ts (barrel export)**

```typescript
export * from './types/common';
export * from './types/category';
export * from './types/formula';
export * from './types/user';
export * from './types/audit';
export * from './constants';
```

- [ ] **Step 10: Verify**

```bash
cd packages/shared
npx tsc --noEmit
# Should compile without errors
```

---

### Task 3: NestJS Server Skeleton

**Files:**
- Create: `packages/server/package.json`
- Create: `packages/server/tsconfig.json`
- Create: `packages/server/nest-cli.json`
- Create: `packages/server/src/main.ts`
- Create: `packages/server/src/app.module.ts`
- Create: `packages/server/src/app.controller.ts`

**Interfaces:**
- Consumes: `@medical-compute/shared` from Task 2
- Produces: Running NestJS server on port 3000 with global prefix `/api/v1`, CORS enabled, validation pipe. Empty app module ready for feature modules.

- [ ] **Step 1: Write packages/server/package.json**

```json
{
  "name": "@medical-compute/server",
  "version": "0.0.1",
  "scripts": {
    "dev": "nest start --watch",
    "build": "nest build",
    "start": "node dist/main",
    "start:prod": "node dist/main"
  },
  "dependencies": {
    "@medical-compute/shared": "workspace:*",
    "@nestjs/common": "^10.3.0",
    "@nestjs/core": "^10.3.0",
    "@nestjs/platform-express": "^10.3.0",
    "@nestjs/typeorm": "^10.0.0",
    "@nestjs/jwt": "^10.2.0",
    "@nestjs/passport": "^10.0.0",
    "@nestjs/config": "^3.1.0",
    "typeorm": "^0.3.19",
    "pg": "^8.11.0",
    "passport": "^0.7.0",
    "passport-jwt": "^4.0.1",
    "bcrypt": "^5.1.0",
    "class-validator": "^0.14.0",
    "class-transformer": "^0.5.1",
    "redis": "^4.6.0",
    "uuid": "^9.0.0",
    "reflect-metadata": "^0.2.1",
    "rxjs": "^7.8.0"
  },
  "devDependencies": {
    "@nestjs/cli": "^10.3.0",
    "@nestjs/schematics": "^10.1.0",
    "@types/node": "^20.10.0",
    "@types/passport-jwt": "^4.0.0",
    "@types/bcrypt": "^5.0.0",
    "@types/uuid": "^9.0.0",
    "@types/express": "^4.17.0",
    "ts-node": "^10.9.0",
    "typescript": "^5.3.0"
  }
}
```

- [ ] **Step 2: Write packages/server/tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src",
    "baseUrl": "./src",
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Write nest-cli.json**

```json
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "deleteOutDir": true
  }
}
```

- [ ] **Step 4: Write src/main.ts**

```typescript
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(3000);
  console.log('Server running on http://localhost:3000');
}
bootstrap();
```

- [ ] **Step 5: Write src/app.module.ts**

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [AppController],
})
export class AppModule {}
```

- [ ] **Step 6: Write src/app.controller.ts**

```typescript
import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get('health')
  health() {
    return { code: 200, message: 'ok', data: { timestamp: new Date().toISOString() } };
  }
}
```

- [ ] **Step 7: Install dependencies and verify**

```bash
cd packages/server
pnpm install
pnpm dev &
sleep 3
curl http://localhost:3000/api/v1/health
# Expected: {"code":200,"message":"ok","data":{"timestamp":"..."}}
kill %1
```

---

### Task 4: Admin Vue 3 Skeleton

**Files:**
- Create: `packages/admin/package.json`
- Create: `packages/admin/vite.config.ts`
- Create: `packages/admin/tsconfig.json`
- Create: `packages/admin/tsconfig.node.json`
- Create: `packages/admin/index.html`
- Create: `packages/admin/src/main.ts`
- Create: `packages/admin/src/App.vue`
- Create: `packages/admin/src/router/index.ts`
- Create: `packages/admin/src/views/Login.vue`
- Create: `packages/admin/src/views/Dashboard.vue`
- Create: `packages/admin/env.d.ts`

**Interfaces:**
- Produces: Vue 3 SPA running on port 5173 with Element Plus, Vue Router, Pinia. Login page (placeholder) and Dashboard with sidebar layout skeleton.

- [ ] **Step 1: Write packages/admin/package.json**

```json
{
  "name": "@medical-compute/admin",
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite --port 5173",
    "build": "vue-tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "vue": "^3.4.0",
    "vue-router": "^4.2.0",
    "pinia": "^2.1.0",
    "element-plus": "^2.5.0",
    "@element-plus/icons-vue": "^2.3.0",
    "axios": "^1.6.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.0",
    "vite": "^5.1.0",
    "vue-tsc": "^2.0.0",
    "typescript": "^5.3.0",
    "@types/node": "^20.10.0"
  }
}
```

- [ ] **Step 2: Write vite.config.ts**

```typescript
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';

export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { '@': resolve(__dirname, 'src') } },
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } },
  },
});
```

- [ ] **Step 3: Write index.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>医学公式管理后台</title>
</head>
<body>
  <div id="app"></div>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
```

- [ ] **Step 4: Write src/main.ts**

```typescript
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import zhCn from 'element-plus/dist/locale/zh-cn.mjs';
import App from './App.vue';
import router from './router';

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.use(ElementPlus, { locale: zhCn });
app.mount('#app');
```

- [ ] **Step 5: Write src/App.vue**

```vue
<template>
  <router-view />
</template>
```

- [ ] **Step 6: Write src/router/index.ts**

```typescript
import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/Login.vue'),
    },
    {
      path: '/',
      name: 'Dashboard',
      component: () => import('@/views/Dashboard.vue'),
    },
  ],
});

export default router;
```

- [ ] **Step 7: Write src/views/Login.vue (placeholder)**

```vue
<template>
  <div class="login-container">
    <el-card class="login-card">
      <h2>医学公式管理后台</h2>
      <el-form>
        <el-form-item><el-input v-model="username" placeholder="用户名" /></el-form-item>
        <el-form-item><el-input v-model="password" type="password" placeholder="密码" /></el-form-item>
        <el-form-item><el-button type="primary" style="width:100%">登录</el-button></el-form-item>
      </el-form>
    </el-card>
  </div>
</template>
<script setup lang="ts">
import { ref } from 'vue';
const username = ref('');
const password = ref('');
</script>
<style scoped>
.login-container { display:flex; justify-content:center; align-items:center; height:100vh; background:#f5f5f5; }
.login-card { width:400px; }
</style>
```

- [ ] **Step 8: Write src/views/Dashboard.vue (sidebar layout)**

```vue
<template>
  <el-container style="height:100vh">
    <el-aside width="220px" style="background:#304156">
      <div class="logo">医学公式平台</div>
      <el-menu background-color="#304156" text-color="#bfcbd9" active-text-color="#409EFF" router>
        <el-menu-item index="/"><el-icon><DataAnalysis /></el-icon>工作台</el-menu-item>
        <el-sub-menu index="content">
          <template #title><el-icon><Folder /></el-icon>内容管理</template>
          <el-menu-item index="/categories">分类管理</el-menu-item>
          <el-menu-item index="/formulas">公式管理</el-menu-item>
        </el-sub-menu>
        <el-menu-item index="/users"><el-icon><User /></el-icon>用户管理</el-menu-item>
        <el-menu-item index="/audit"><el-icon><Document /></el-icon>审计日志</el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header><span>工作台</span><el-button @click="logout">退出</el-button></el-header>
      <el-main><router-view /></el-main>
    </el-container>
  </el-container>
</template>
<script setup lang="ts">
const logout = () => { /* TODO */ };
</script>
<style scoped>
.logo { color:#fff; text-align:center; padding:16px; font-size:18px; font-weight:bold; }
.el-header { display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e6e6e6; }
</style>
```

- [ ] **Step 9: Write env.d.ts**

```typescript
/// <reference types="vite/client" />
declare module '*.vue' { import type { DefineComponent } from 'vue'; const component: DefineComponent<{}, {}, any>; export default component; }
declare module 'element-plus/dist/locale/zh-cn.mjs';
```

- [ ] **Step 10: Install and verify**

```bash
cd packages/admin
pnpm install
pnpm dev &
sleep 3
curl -s http://localhost:5173 | head -5
# Should return HTML page
kill %1
```

---

### Task 5: H5 Vue 3 Skeleton

**Files:**
- Create: `packages/h5/package.json`
- Create: `packages/h5/vite.config.ts`
- Create: `packages/h5/tsconfig.json`
- Create: `packages/h5/tsconfig.node.json`
- Create: `packages/h5/index.html`
- Create: `packages/h5/src/main.ts`
- Create: `packages/h5/src/App.vue`
- Create: `packages/h5/src/router/index.ts`
- Create: `packages/h5/src/views/Home.vue`
- Create: `packages/h5/env.d.ts`

**Interfaces:**
- Produces: Vue 3 H5 app on port 5174 with Vant UI, Vue Router. Home page with search bar and category list placeholder.

- [ ] **Step 1: Write packages/h5/package.json**

```json
{
  "name": "@medical-compute/h5",
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite --port 5174",
    "build": "vue-tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "vue": "^3.4.0",
    "vue-router": "^4.2.0",
    "pinia": "^2.1.0",
    "vant": "^4.8.0",
    "@vant/use": "^1.6.0",
    "axios": "^1.6.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.0",
    "vite": "^5.1.0",
    "vue-tsc": "^2.0.0",
    "typescript": "^5.3.0",
    "@types/node": "^20.10.0",
    "unplugin-vue-components": "^0.26.0",
    "@vant/auto-import-resolver": "^1.2.0"
  }
}
```

- [ ] **Step 2: Write vite.config.ts**

```typescript
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import Components from 'unplugin-vue-components/vite';
import { VantResolver } from '@vant/auto-import-resolver';
import { resolve } from 'path';

export default defineConfig({
  plugins: [vue(), Components({ resolvers: [VantResolver()] })],
  resolve: { alias: { '@': resolve(__dirname, 'src') } },
  server: { port: 5174, proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } } },
});
```

- [ ] **Step 3: Write index.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>医学公式计算</title>
</head>
<body>
  <div id="app"></div>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
```

- [ ] **Step 4: Write src/main.ts**

```typescript
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import 'vant/lib/index.css';

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.mount('#app');
```

- [ ] **Step 5: Write src/App.vue**

```vue
<template>
  <router-view />
</template>
```

- [ ] **Step 6: Write src/router/index.ts**

```typescript
import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'Home', component: () => import('@/views/Home.vue') },
    { path: '/category/:id', name: 'Category', component: () => import('@/views/Category.vue') },
    { path: '/formula/:id', name: 'Formula', component: () => import('@/views/Formula.vue') },
    { path: '/history', name: 'History', component: () => import('@/views/History.vue') },
  ],
});

export default router;
```

- [ ] **Step 7: Write src/views/Home.vue (placeholder)**

```vue
<template>
  <div class="home">
    <van-search v-model="keyword" placeholder="搜索公式" shape="round" />
    <div class="category-list">
      <van-cell v-for="cat in categories" :key="cat.category_id" :title="cat.category_name" is-link @click="$router.push(`/category/${cat.category_id}`)" />
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref } from 'vue';
const keyword = ref('');
const categories = ref<Array<{category_id:string; category_name:string}>>([]);
</script>
```

- [ ] **Step 8: Write env.d.ts** (same as admin)

- [ ] **Step 9: Install and verify**

```bash
cd packages/h5
pnpm install
pnpm dev &
sleep 3
curl -s http://localhost:5174 | head -5
kill %1
```

---

## Phase 2: Database & ORM Setup

### Task 6: Docker Compose Infrastructure

**Files:**
- Create: `docker-compose.yml`
- Create: `packages/server/.env`

**Interfaces:**
- Produces: PostgreSQL 16 on port 5432, Redis 7 on port 6379. Database `medical_formula`, user `postgres`/`postgres`.

- [ ] **Step 1: Write docker-compose.yml**

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: medical_formula
    ports:
      - '5432:5432'
    volumes:
      - pgdata:/var/lib/postgresql/data
  redis:
    image: redis:7-alpine
    ports:
      - '6379:6379'
volumes:
  pgdata:
```

- [ ] **Step 2: Write packages/server/.env**

```
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=medical_formula
JWT_SECRET=dev-secret-change-in-production
JWT_EXPIRES_IN=7d
REDIS_HOST=localhost
REDIS_PORT=6379
```

- [ ] **Step 3: Start infrastructure**

```bash
docker compose up -d
docker compose ps
# Should show postgres and redis running
sleep 3
```

- [ ] **Step 4: Verify PostgreSQL connection**

```bash
docker compose exec postgres psql -U postgres -d medical_formula -c "SELECT 1;"
# Expected: 1
```

---

### Task 7: Database Migration Scripts

**Files:**
- Create: `packages/server/migrations/001_create_schemas.sql`
- Create: `packages/server/migrations/002_create_biz_category.sql`
- Create: `packages/server/migrations/003_create_biz_formula.sql`
- Create: `packages/server/migrations/004_create_biz_formula_version.sql`
- Create: `packages/server/migrations/005_create_biz_calculation_history.sql`
- Create: `packages/server/migrations/006_create_sys_user.sql`
- Create: `packages/server/migrations/007_create_sys_role.sql`
- Create: `packages/server/migrations/008_create_sys_user_role.sql`
- Create: `packages/server/migrations/009_create_audit_tables.sql`

**Interfaces:**
- Produces: All 10 tables from the design doc created in PostgreSQL, with constraints, indexes, and comments matching the DDL from the spec exactly.

- [ ] **Step 1: Write 001_create_schemas.sql**

```sql
create schema if not exists audit;
```

- [ ] **Step 2: Write migration files 002-009**

Copy the exact DDL from the design doc sections 3.2 through 3.10. For example, `002_create_biz_category.sql` contains the `create table biz_category(...)` block with all comments and indexes from section 3.2.

- [ ] **Step 3: Run all migrations**

```bash
for f in packages/server/migrations/*.sql; do
  docker compose exec -T postgres psql -U postgres -d medical_formula < "$f"
  echo "Ran: $f"
done
```

- [ ] **Step 4: Verify tables exist**

```bash
docker compose exec postgres psql -U postgres -d medical_formula -c "\dt public.*"
docker compose exec postgres psql -U postgres -d medical_formula -c "\dt audit.*"
# Should show: biz_category, biz_formula, biz_formula_version, biz_calculation_history, sys_user, sys_role, sys_user_role
# Should show: audit_operation_log, audit_data_change
```

---

### Task 8: TypeORM Connection & Entities

**Files:**
- Create: `packages/server/src/config/database.config.ts`
- Create: `packages/server/src/common/entities/base.entity.ts`
- Create: `packages/server/src/category/category.entity.ts`
- Create: `packages/server/src/formula/formula.entity.ts`
- Create: `packages/server/src/formula/formula-version.entity.ts`
- Create: `packages/server/src/formula/calculation-history.entity.ts`
- Create: `packages/server/src/user/user.entity.ts`
- Create: `packages/server/src/user/role.entity.ts`
- Create: `packages/server/src/audit/audit-operation-log.entity.ts`
- Create: `packages/server/src/audit/audit-data-change.entity.ts`
- Modify: `packages/server/src/app.module.ts`

**Interfaces:**
- Consumes: `@medical-compute/shared` types from Task 2, database tables from Task 7
- Produces: TypeORM DataSource connected to PostgreSQL. All entity classes with decorators matching the DB schema.

- [ ] **Step 1: Write config/database.config.ts**

```typescript
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const databaseConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_DATABASE || 'medical_formula',
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  synchronize: false, // Use migrations, not sync
  logging: process.env.NODE_ENV === 'development',
};
```

- [ ] **Step 2: Write common/entities/base.entity.ts**

```typescript
import { Column, PrimaryGeneratedColumn } from 'typeorm';

export abstract class BaseEntity {
  abstract id: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenant_id: string;

  @Column({ name: 'create_time', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  create_time: Date;

  @Column({ name: 'create_by', type: 'uuid', nullable: true })
  create_by: string | null;

  @Column({ name: 'update_time', type: 'timestamp', nullable: true })
  update_time: Date | null;

  @Column({ name: 'update_by', type: 'uuid', nullable: true })
  update_by: string | null;

  @Column({ name: 'remark', type: 'varchar', length: 500, nullable: true })
  remark: string | null;
}

export abstract class SoftDeleteEntity extends BaseEntity {
  @Column({ name: 'del_flag', type: 'smallint', default: 0 })
  del_flag: number;
}
```

- [ ] **Step 3: Write user/user.entity.ts**

Use `@Entity('sys_user')`, with `user_id` as `@PrimaryGeneratedColumn('uuid')`, all columns matching section 3.6 DDL.

- [ ] **Step 4: Write all remaining entity files**

category.entity.ts (biz_category), formula.entity.ts (biz_formula), formula-version.entity.ts (biz_formula_version), calculation-history.entity.ts (biz_calculation_history), role.entity.ts (sys_role), audit-operation-log.entity.ts (audit schema), audit-data-change.entity.ts (audit schema). Each matching their respective DDL from the design doc.

- [ ] **Step 5: Update app.module.ts to add TypeORM**

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { databaseConfig } from './config/database.config';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(databaseConfig),
  ],
  controllers: [AppController],
})
export class AppModule {}
```

- [ ] **Step 6: Verify database connection**

```bash
cd packages/server
pnpm dev &
sleep 5
curl http://localhost:3000/api/v1/health
# Should return healthy (TypeORM connects on first query)
kill %1
```

---

### Task 9: Common NestJS Modules

**Files:**
- Create: `packages/server/src/common/filters/http-exception.filter.ts`
- Create: `packages/server/src/common/interceptors/response.interceptor.ts`
- Create: `packages/server/src/common/decorators/current-user.decorator.ts`
- Create: `packages/server/src/common/decorators/public.decorator.ts`
- Modify: `packages/server/src/main.ts` (add filter and interceptor)

**Interfaces:**
- Produces: `ResponseInterceptor` wrapping all responses in `{code, message, data}`. `HttpExceptionFilter` for unified error format. `@CurrentUser()` parameter decorator. `@Public()` route decorator.

- [ ] **Step 1: Write filters/http-exception.filter.ts**

```typescript
import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const message = exception instanceof HttpException ? exception.message : 'Internal server error';
    response.status(status).json({ code: status, message, data: null });
  }
}
```

- [ ] **Step 2: Write interceptors/response.interceptor.ts**

```typescript
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(map(data => ({ code: 200, message: 'success', data })));
  }
}
```

- [ ] **Step 3: Write decorators**

`current-user.decorator.ts`: `export const CurrentUser = createParamDecorator((data: unknown, ctx: ExecutionContext) => { const req = ctx.switchToHttp().getRequest(); return req.user; });`
`public.decorator.ts`: `export const IS_PUBLIC_KEY = 'isPublic'; export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);`

- [ ] **Step 4: Update main.ts to register filter and interceptor**

```typescript
app.useGlobalFilters(new HttpExceptionFilter());
app.useGlobalInterceptors(new ResponseInterceptor());
```

- [ ] **Step 5: Verify error handling**

```bash
cd packages/server
pnpm dev &
sleep 3
curl http://localhost:3000/api/v1/nonexistent
# Expected: {"code":404,"message":"Cannot GET /api/v1/nonexistent","data":null}
kill %1
```

---

## Phase 3: Auth Module

### Task 10: User Registration Service

**Files:**
- Create: `packages/server/src/user/user.module.ts`
- Create: `packages/server/src/user/user.service.ts`
- Create: `packages/server/src/user/user.controller.ts`
- Create: `packages/server/src/user/dto/create-user.dto.ts`
- Modify: `packages/server/src/app.module.ts` (add UserModule)

**Interfaces:**
- Consumes: `User` entity (Task 8), `@CurrentUser()`/`@Public()` decorators (Task 9)
- Produces: `UserService.createUser(dto)` — creates user with bcrypt-hashed password. `UserService.findByUsername(username)`. `UserController` with `POST /users` (admin only).

- [ ] **Step 1: Write user.module.ts**

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';
import { UserService } from './user.service';
import { UserController } from './user.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [UserService],
  controllers: [UserController],
  exports: [UserService],
})
export class UserModule {}
```

- [ ] **Step 2: Write dto/create-user.dto.ts**

```typescript
import { IsString, IsOptional, IsIn, Length } from 'class-validator';

export class CreateUserDto {
  @IsString() @Length(2, 64) username: string;
  @IsString() @Length(6, 32) password: string;
  @IsOptional() @IsString() real_name?: string;
  @IsOptional() @IsString() mobile?: string;
  @IsOptional() @IsString() email?: string;
  @IsIn([0, 1, 2, 3, 4, 5]) user_type: number;
}
```

- [ ] **Step 3: Write user.service.ts**

```typescript
import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { User } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UserService {
  constructor(@InjectRepository(User) private userRepo: Repository<User>) {}

  async createUser(dto: CreateUserDto): Promise<User> {
    const existing = await this.userRepo.findOne({ where: { username: dto.username } });
    if (existing) throw new ConflictException('用户名已存在');
    const user = this.userRepo.create({
      user_id: uuidv4(),
      tenant_id: '00000000-0000-0000-0000-000000000001', // default tenant
      username: dto.username,
      password_hash: await bcrypt.hash(dto.password, 10),
      real_name: dto.real_name || null,
      mobile: dto.mobile || null,
      email: dto.email || null,
      user_type: dto.user_type,
    });
    return this.userRepo.save(user);
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { username, del_flag: 0 } });
  }

  async findById(user_id: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { user_id, del_flag: 0 } });
  }

  async findAll(page = 1, pageSize = 20): Promise<{ items: User[]; total: number }> {
    const [items, total] = await this.userRepo.findAndCount({
      where: { del_flag: 0 },
      skip: (page - 1) * pageSize,
      take: pageSize,
      order: { create_time: 'DESC' },
    });
    return { items, total };
  }
}
```

- [ ] **Step 4: Write user.controller.ts**

```typescript
import { Controller, Post, Get, Body, Query, UseGuards } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';

@Controller('users')
export class UserController {
  constructor(private userService: UserService) {}

  @Post()
  async create(@Body() dto: CreateUserDto) {
    return this.userService.createUser(dto);
  }

  @Get()
  async list(@Query('page') page = 1, @Query('pageSize') pageSize = 20) {
    return this.userService.findAll(+page, +pageSize);
  }
}
```

- [ ] **Step 5: Update app.module.ts** — add `UserModule` to imports

- [ ] **Step 6: Test user creation**

```bash
cd packages/server && pnpm dev &
sleep 3
curl -X POST http://localhost:3000/api/v1/users -H 'Content-Type: application/json' -d '{"username":"admin","password":"admin123","user_type":4}'
# Expected: {"code":200,"message":"success","data":{"user_id":"...","username":"admin",...}}
curl -X POST http://localhost:3000/api/v1/users -H 'Content-Type: application/json' -d '{"username":"admin","password":"test","user_type":4}'
# Expected: {"code":409,"message":"用户名已存在","data":null}
kill %1
```

---

### Task 11: JWT Authentication (Login + Strategy)

**Files:**
- Create: `packages/server/src/auth/auth.module.ts`
- Create: `packages/server/src/auth/auth.service.ts`
- Create: `packages/server/src/auth/auth.controller.ts`
- Create: `packages/server/src/auth/jwt.strategy.ts`
- Create: `packages/server/src/auth/dto/login.dto.ts`
- Create: `packages/server/src/auth/guards/jwt-auth.guard.ts`
- Create: `packages/server/src/auth/guards/roles.guard.ts`
- Create: `packages/server/src/auth/decorators/roles.decorator.ts`
- Modify: `packages/server/src/app.module.ts`

**Interfaces:**
- Consumes: `UserModule` (Task 10)
- Produces: `POST /auth/login` returning JWT token. `JwtAuthGuard` protecting routes. `@Roles()` decorator for RBAC. `JwtStrategy` validating tokens.

- [ ] **Step 1: Write auth.module.ts**

```typescript
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UserModule } from '../user/user.module';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    UserModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get('JWT_SECRET'),
        signOptions: { expiresIn: config.get('JWT_EXPIRES_IN', '7d') },
      }),
    }),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
```

- [ ] **Step 2: Write dto/login.dto.ts**

```typescript
import { IsString } from 'class-validator';
export class LoginDto {
  @IsString() username: string;
  @IsString() password: string;
}
```

- [ ] **Step 3: Write auth.service.ts**

```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserService } from '../user/user.service';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
  ) {}

  async login(username: string, password: string) {
    const user = await this.userService.findByUsername(username);
    if (!user) throw new UnauthorizedException('用户名或密码错误');
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) throw new UnauthorizedException('用户名或密码错误');
    const payload = { sub: user.user_id, username: user.username, user_type: user.user_type, tenant_id: user.tenant_id };
    return { access_token: this.jwtService.sign(payload), user: { user_id: user.user_id, username: user.username, real_name: user.real_name, user_type: user.user_type } };
  }

  async getProfile(userId: string) {
    return this.userService.findById(userId);
  }
}
```

- [ ] **Step 4: Write jwt.strategy.ts**

```typescript
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get('JWT_SECRET'),
    });
  }

  async validate(payload: { sub: string; username: string; user_type: number; tenant_id: string }) {
    return { user_id: payload.sub, username: payload.username, user_type: payload.user_type, tenant_id: payload.tenant_id };
  }
}
```

- [ ] **Step 5: Write guards/jwt-auth.guard.ts**

```typescript
import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) { super(); }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;
    return super.canActivate(context);
  }
}
```

- [ ] **Step 6: Write guards/roles.guard.ts**

```typescript
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '@medical-compute/shared';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (!requiredRoles) return true;
    const { user } = context.switchToHttp().getRequest();
    const userTypeMap: Record<number, string> = { 0: 'doctor', 1: 'nurse', 2: 'content_editor', 3: 'content_admin', 4: 'super_admin', 5: 'auditor' };
    return requiredRoles.includes(userTypeMap[user.user_type]);
  }
}
```

- [ ] **Step 7: Write auth.controller.ts**

```typescript
import { Controller, Post, Get, Body, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.username, dto.password);
  }

  @Get('me')
  getProfile(@CurrentUser() user: any) {
    return this.authService.getProfile(user.user_id);
  }
}
```

- [ ] **Step 8: Update app.module.ts** — add `AuthModule`, register `JwtAuthGuard` and `RolesGuard` as global

```typescript
import { APP_GUARD } from '@nestjs/core';
// In providers:
{ provide: APP_GUARD, useClass: JwtAuthGuard },
{ provide: APP_GUARD, useClass: RolesGuard },
```

- [ ] **Step 9: Test login flow**

```bash
curl -X POST http://localhost:3000/api/v1/auth/login -H 'Content-Type: application/json' -d '{"username":"admin","password":"admin123"}'
# Expected: {"code":200,...,"data":{"access_token":"eyJ...","user":{...}}}
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login -H 'Content-Type: application/json' -d '{"username":"admin","password":"admin123"}' | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
curl http://localhost:3000/api/v1/auth/me -H "Authorization: Bearer $TOKEN"
# Expected: user profile
```

---

### Task 12: Seed Default Roles & Admin User

**Files:**
- Create: `packages/server/src/scripts/seed.ts`

**Interfaces:**
- Consumes: `UserService`, TypeORM connection from Tasks 8-11
- Produces: 5 default roles (super_admin, content_admin, content_editor, auditor, doctor) and 1 admin user (admin/admin123 with super_admin role) in the database.

- [ ] **Step 1: Write seed script**

Use TypeORM DataSource directly or call UserService. Insert `sys_role` rows for each role (role_code values from constants). Insert `sys_user_role` for admin. Skip if already exists.

- [ ] **Step 2: Add seed script to package.json**

```json
"seed": "ts-node src/scripts/seed.ts"
```

- [ ] **Step 3: Run seed**

```bash
cd packages/server
pnpm seed
docker compose exec postgres psql -U postgres -d medical_formula -c "SELECT * FROM sys_role;"
# Should show 5 roles
docker compose exec postgres psql -U postgres -d medical_formula -c "SELECT role_id FROM sys_user_role WHERE user_id=(SELECT user_id FROM sys_user WHERE username='admin');"
# Should show role assignments
```

---

## Phase 4: Category Module

### Task 13: Category CRUD (Backend)

**Files:**
- Create: `packages/server/src/category/category.module.ts`
- Create: `packages/server/src/category/category.service.ts`
- Create: `packages/server/src/category/category.controller.ts`
- Create: `packages/server/src/category/dto/create-category.dto.ts`
- Create: `packages/server/src/category/dto/update-category.dto.ts`
- Modify: `packages/server/src/app.module.ts`

**Interfaces:**
- Consumes: `Category` entity (Task 8), JWT guards (Task 11), `@medical-compute/shared` types
- Produces: Full CRUD API at `/api/v1/categories`:
  - `GET /categories` — list all (active), ordered by sort_no
  - `GET /categories/:id` — detail
  - `POST /categories` — create (content_admin+)
  - `PUT /categories/:id` — update (content_admin+)
  - `DELETE /categories/:id` — soft delete (content_admin+)

- [ ] **Step 1: Write category.module.ts**

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from './category.entity';
import { CategoryService } from './category.service';
import { CategoryController } from './category.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Category])],
  providers: [CategoryService],
  controllers: [CategoryController],
  exports: [CategoryService],
})
export class CategoryModule {}
```

- [ ] **Step 2: Write DTOs**

`create-category.dto.ts`: `@IsString() category_name`, `@IsOptional() @IsString() icon`, `@IsOptional() @IsInt() sort_no`
`update-category.dto.ts`: `Partial<CreateCategoryDto>` + `@IsOptional() @IsIn([0,1]) status`

- [ ] **Step 3: Write category.service.ts**

Methods:
- `findAllActive()`: `this.categoryRepo.find({ where: { status: 0, del_flag: 0 }, order: { sort_no: 'ASC' } })`
- `findById(id)`: `this.categoryRepo.findOne({ where: { category_id: id, del_flag: 0 } })`
- `create(dto, userId)`: create with `uuidv4()`, `tenant_id` from context
- `update(id, dto)`: update allowed fields
- `softDelete(id)`: set `del_flag = 1`

- [ ] **Step 4: Write category.controller.ts**

```typescript
@Controller('categories')
export class CategoryController {
  @Get()
  findAll() { return this.categoryService.findAllActive(); }

  @Post()
  @Roles('super_admin', 'content_admin', 'content_editor')
  create(@Body() dto: CreateCategoryDto, @CurrentUser() user) {
    return this.categoryService.create(dto, user.user_id);
  }
  // ... similar for PUT /:id, DELETE /:id
}
```

- [ ] **Step 5: Test CRUD**

```bash
curl http://localhost:3000/api/v1/categories -H "Authorization: Bearer $TOKEN"
# Initially empty

curl -X POST http://localhost:3000/api/v1/categories -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" -d '{"category_name":"评估量表","sort_no":0}'
# Expected: created category

curl http://localhost:3000/api/v1/categories -H "Authorization: Bearer $TOKEN"
# Should show the category
```

---

## Phase 5: Formula Module (Backend)

### Task 14: Formula CRUD Service

**Files:**
- Create: `packages/server/src/formula/formula.module.ts`
- Create: `packages/server/src/formula/formula.service.ts`
- Create: `packages/server/src/formula/formula.controller.ts`
- Create: `packages/server/src/formula/dto/create-formula.dto.ts`
- Create: `packages/server/src/formula/dto/update-formula.dto.ts`
- Modify: `packages/server/src/app.module.ts`

**Interfaces:**
- Consumes: `Formula` + `FormulaVersion` entities (Task 8), `Category` entity, shared types
- Produces: CRUD at `/api/v1/formulas`:
  - `GET /formulas` — list with pagination, filter by category_id, status, keyword search
  - `GET /formulas/published` — H5 endpoint: list published formulas with config
  - `GET /formulas/:id` — detail with current config
  - `GET /formulas/:id/published` — H5 endpoint: published version with full config
  - `POST /formulas` — create draft
  - `PUT /formulas/:id` — update
  - `DELETE /formulas/:id` — soft delete

- [ ] **Step 1: Write formula.module.ts**

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Formula } from './formula.entity';
import { FormulaVersion } from './formula-version.entity';
import { FormulaService } from './formula.service';
import { FormulaController } from './formula.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Formula, FormulaVersion])],
  providers: [FormulaService],
  controllers: [FormulaController],
  exports: [FormulaService],
})
export class FormulaModule {}
```

- [ ] **Step 2: Write formula.service.ts**

Key methods:
- `findAll(params: { category_id?, status?, keyword?, page, pageSize })`: QueryBuilder with left joins on category for name matching, filter by del_flag=0
- `findPublished(params)`: only status=2 (published), returns formulas with their published_version joined
- `findOne(id)`: includes current config
- `findPublishedById(id)`: eagerly loads the published version's config via `published_version_id` join
- `create(dto, userId)`: creates formula with status=0 (draft), also creates first FormulaVersion (version_no=1) with the config
- `update(id, dto)`: partial update
- `softDelete(id)`: set del_flag=1

- [ ] **Step 3: Write formula.controller.ts**

```typescript
@Controller('formulas')
export class FormulaController {
  @Get()
  findAll(@Query() query) { /* paginated admin list */ }

  @Public()
  @Get('published')
  findPublished(@Query() query) { /* H5: published formulas */ }

  @Get(':id')
  findOne(@Param('id') id: string) { /* admin detail */ }

  @Public()
  @Get(':id/published')
  findPublishedById(@Param('id') id: string) { /* H5: full config for calculation */ }

  @Post()
  @Roles('super_admin', 'content_admin', 'content_editor')
  create(@Body() dto: CreateFormulaDto, @CurrentUser() user) { /* create draft */ }

  @Put(':id')
  @Roles('super_admin', 'content_admin', 'content_editor')
  update(@Param('id') id: string, @Body() dto: UpdateFormulaDto) { /* update */ }
}
```

- [ ] **Step 4: Write DTOs**

`create-formula.dto.ts`:
```typescript
import { IsString, IsUUID, IsOptional, IsObject } from 'class-validator';
export class CreateFormulaDto {
  @IsUUID() category_id: string;
  @IsString() formula_name: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() icon?: string;
  @IsOptional() @IsString() reference_text?: string;
  @IsOptional() @IsObject() formula_config_json?: Record<string, any>;
  @IsOptional() @IsObject() display_config_json?: Record<string, any>;
}
```

- [ ] **Step 5: Test**

```bash
CATEGORY_ID=$(curl -s http://localhost:3000/api/v1/categories -H "Authorization: Bearer $TOKEN" | grep -o '"category_id":"[^"]*"' | head -1 | cut -d'"' -f4)
curl -X POST http://localhost:3000/api/v1/formulas -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" -d "{\"category_id\":\"$CATEGORY_ID\",\"formula_name\":\"eGFR 估算肾小球滤过率\",\"description\":\"评估肾小球滤过功能\"}"
# Expected: created formula with status=0
```

---

### Task 15: Formula Engine (Expression Evaluator)

**Files:**
- Create: `packages/server/src/formula/engine/formula-engine.service.ts`
- Create: `packages/server/src/formula/engine/expression-evaluator.ts`
- Create: `packages/server/src/formula/engine/node-executor.ts`
- Create: `packages/server/src/formula/engine/formula-engine.service.spec.ts`

**Interfaces:**
- Consumes: `IFormulaConfig` type from shared, `FormulaService` from Task 14
- Produces: `FormulaEngineService.execute(formulaId, inputs)` — parses config nodes into dependency graph, resolves in topological order, evaluates expressions with mathjs, returns results. TypeScript compile to JS function for H5 delivery.

- [ ] **Step 1: Write expression-evaluator.ts**

```typescript
import { evaluate } from 'mathjs';

export class ExpressionEvaluator {
  evaluate(expression: string, scope: Record<string, number | string>): number | string {
    return evaluate(expression, scope);
  }

  compile(expression: string): string {
    // Return a JavaScript function string that can be executed in browser
    return `return (${expression});`;
  }
}
```

Install mathjs: `pnpm add mathjs` in server package.

- [ ] **Step 2: Write node-executor.ts**

```typescript
import { IFormulaConfig, IFormulaNode } from '@medical-compute/shared';

export class NodeExecutor {
  constructor(private evaluator: ExpressionEvaluator) {}

  executeNode(node: IFormulaNode, inputs: Record<string, unknown>, nodeResults: Map<string, number>): number | string {
    switch (node.type) {
      case 'operation': {
        const scope = { ...inputs };
        for (const conn of node.connections) {
          if (conn.fromNode) scope[conn.toParam] = nodeResults.get(conn.fromNode);
          if (conn.fromInput) scope[conn.toParam] = inputs[conn.fromInput];
        }
        return this.evaluator.evaluate(node.config.expression as string, scope as any);
      }
      case 'condition': {
        const scope = { ...inputs };
        for (const conn of node.connections) {
          if (conn.fromNode) scope[conn.toParam as string] = nodeResults.get(conn.fromNode);
          if (conn.fromInput) scope[conn.toParam as string] = inputs[conn.fromInput];
        }
        const conditionMet = this.evaluator.evaluate(node.config.condition as string, scope as any);
        if (conditionMet) return this.evaluator.evaluate(node.config.trueExpr as string, scope as any);
        return this.evaluator.evaluate(node.config.falseExpr as string, scope as any);
      }
      case 'score_sum': {
        let sum = 0;
        for (const conn of node.connections) {
          if (conn.fromInput) sum += Number(inputs[conn.fromInput]) || 0;
        }
        return sum;
      }
      case 'lookup': {
        const table = node.config.table as Array<{ input: number; output: number }>;
        const conn = node.connections[0];
        const val = conn.fromInput ? Number(inputs[conn.fromInput]) : (conn.fromNode ? nodeResults.get(conn.fromNode) : 0);
        const match = table.find(row => row.input === val);
        return match?.output ?? 0;
      }
      default: return 0;
    }
  }
}
```

- [ ] **Step 3: Write formula-engine.service.ts**

```typescript
import { Injectable } from '@nestjs/common';
import { IFormulaConfig, IFormulaOutput } from '@medical-compute/shared';
import { ExpressionEvaluator } from './expression-evaluator';
import { NodeExecutor } from './node-executor';

export interface CalculationResult {
  key: string;
  label: string;
  value: number | string;
  unit?: string;
  rangeLabel?: string;
  rangeColor?: string;
}

@Injectable()
export class FormulaEngineService {
  private evaluator = new ExpressionEvaluator();
  private executor = new NodeExecutor(this.evaluator);

  execute(config: IFormulaConfig, inputs: Record<string, unknown>): CalculationResult[] {
    const nodeResults = new Map<string, number>();

    // Sort nodes topologically by connection order
    const sorted = this.topologicalSort(config.nodes);
    for (const node of sorted) {
      const result = this.executor.executeNode(node, inputs, nodeResults);
      nodeResults.set(node.id, Number(result));
    }

    return config.outputs.map(output => {
      const value = nodeResults.get(output.computedBy) ?? 0;
      const range = output.ranges?.find(r => {
        const minOk = r.min === undefined || Number(value) >= r.min;
        const maxOk = r.max === undefined || Number(value) <= r.max;
        return minOk && maxOk;
      });
      return { key: output.key, label: output.label, value, unit: output.unit, rangeLabel: range?.label, rangeColor: range?.color };
    });
  }

  private topologicalSort(nodes: IFormulaConfig['nodes']): IFormulaConfig['nodes'] {
    const sorted: typeof nodes = [];
    const visited = new Set<string>();
    const visit = (nodeId: string) => {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);
      const node = nodes.find(n => n.id === nodeId);
      if (!node) return;
      for (const conn of node.connections) {
        if (conn.fromNode) visit(conn.fromNode);
      }
      sorted.push(node!);
    };
    for (const node of nodes) visit(node.id);
    return sorted;
  }

  compileToJs(config: IFormulaConfig): string {
    // Compile formula config to a self-contained JS function string
    // for H5 offline execution
    const executeFn = this.execute.toString();
    return `(function() {
      var inputs = arguments[0];
      ${executeFn.replace('this.executor', 'new (function(){...})()')}
      return execute(config, inputs);
    })`;
  }
}
```

- [ ] **Step 4: Write unit test formula-engine.service.spec.ts**

Test with eGFR config (from design doc section 3.11):
```typescript
describe('FormulaEngineService', () => {
  it('should calculate eGFR with Cockcroft-Gault formula', () => {
    const config: IFormulaConfig = {
      inputs: [
        { key: 'age', label: '年龄', type: 'number', required: true },
        { key: 'gender', label: '性别', type: 'enum', required: true, options: [{ label: '男', value: 'male' }, { label: '女', value: 'female' }] },
        { key: 'weight', label: '体重', type: 'number', unit: 'kg', required: true },
        { key: 'creatinine', label: '血清肌酐', type: 'number', unit: 'mg/dL', required: true },
      ],
      nodes: [
        { id: 'n1', type: 'operation', config: { expression: '(140 - age) * weight / (creatinine * 72)' }, connections: [
          { fromInput: 'age', toParam: 'age' }, { fromInput: 'weight', toParam: 'weight' }, { fromInput: 'creatinine', toParam: 'creatinine' }
        ]},
        { id: 'n2', type: 'condition', config: { condition: 'gender == "female"', trueExpr: 'n1 * 0.85', falseExpr: 'n1' }, connections: [
          { fromInput: 'gender', toParam: 'gender' }, { fromNode: 'n1', toParam: 'n1' }
        ]},
      ],
      outputs: [{ key: 'ccr', label: '肌酐清除率', type: 'number', unit: 'mL/min', computedBy: 'n2' }],
    };
    const result = service.execute(config, { age: 45, gender: 'male', weight: 70, creatinine: 1.2 });
    expect(result[0].value).toBeCloseTo(77.0, 0); // (140-45)*70/(1.2*72) ≈ 77.0
  });
});
```

Run: `npx jest formula-engine.service.spec.ts --passWithNoTests`

---

### Task 16: Formula Version Management & Publishing

**Files:**
- Create: `packages/server/src/formula/formula-version.service.ts`
- Modify: `packages/server/src/formula/formula.module.ts`
- Modify: `packages/server/src/formula/formula.controller.ts` (add version endpoints)

**Interfaces:**
- Consumes: `FormulaVersion` entity, `Formula` entity, `FormulaService`
- Produces:
  - `POST /formulas/:id/versions` — save new draft version (increments version_no)
  - `POST /formulas/:id/submit-review` — change status 0→1
  - `POST /formulas/:id/publish` — change status→2, set published_version_id to latest version (content_admin+)
  - `POST /formulas/:id/offline` — change status→3 (content_admin+)
  - `GET /formulas/:id/versions` — list version history

- [ ] **Step 1: Write formula-version.service.ts**

```typescript
@Injectable()
export class FormulaVersionService {
  constructor(
    @InjectRepository(FormulaVersion) private versionRepo: Repository<FormulaVersion>,
    @InjectRepository(Formula) private formulaRepo: Repository<Formula>,
  ) {}

  async saveDraft(formulaId: string, config: IFormulaConfig, displayConfig: any, changeDescription: string, userId: string, tenantId: string) {
    const formula = await this.formulaRepo.findOne({ where: { formula_id: formulaId } });
    const lastVersion = await this.versionRepo.findOne({ where: { formula_id: formulaId }, order: { version_no: 'DESC' } });
    const version = this.versionRepo.create({
      formula_id: formulaId, tenant_id: tenantId, version_no: (lastVersion?.version_no || 0) + 1,
      formula_config_json: config, display_config_json: displayConfig,
      change_description: changeDescription, create_by: userId,
    });
    return this.versionRepo.save(version);
  }

  async submitReview(formulaId: string) {
    return this.formulaRepo.update(formulaId, { status: 1 }); // 1=pending_review
  }

  async publish(formulaId: string) {
    const lastVersion = await this.versionRepo.findOne({ where: { formula_id: formulaId }, order: { version_no: 'DESC' } });
    return this.formulaRepo.update(formulaId, { status: 2, published_version_id: lastVersion?.version_id });
  }

  async offline(formulaId: string) {
    return this.formulaRepo.update(formulaId, { status: 3 });
  }

  async getVersions(formulaId: string) {
    return this.versionRepo.find({ where: { formula_id: formulaId }, order: { version_no: 'DESC' } });
  }
}
```

- [ ] **Step 2: Add version endpoints to formula.controller.ts**

```typescript
@Post(':id/versions')
@Roles('super_admin', 'content_admin', 'content_editor')
saveDraft(@Param('id') id: string, @Body() dto: SaveVersionDto, @CurrentUser() user) { ... }

@Post(':id/submit-review')
@Roles('super_admin', 'content_admin', 'content_editor')
submitReview(@Param('id') id: string) { ... }

@Post(':id/publish')
@Roles('super_admin', 'content_admin')
publish(@Param('id') id: string) { ... }

@Post(':id/offline')
@Roles('super_admin', 'content_admin')
offline(@Param('id') id: string) { ... }

@Get(':id/versions')
@Roles('super_admin', 'content_admin', 'content_editor')
getVersions(@Param('id') id: string) { ... }
```

- [ ] **Step 3: Test publishing flow**

```bash
# Submit review
curl -X POST http://localhost:3000/api/v1/formulas/$FORMULA_ID/submit-review -H "Authorization: Bearer $TOKEN"
# Publish
curl -X POST http://localhost:3000/api/v1/formulas/$FORMULA_ID/publish -H "Authorization: Bearer $TOKEN"
# Check H5 endpoint
curl http://localhost:3000/api/v1/formulas/published
# Should show the formula
```

---

### Task 17: Calculation History Service

**Files:**
- Create: `packages/server/src/formula/calculation-history.service.ts`
- Create: `packages/server/src/formula/calculation-history.controller.ts`
- Modify: `packages/server/src/formula/formula.module.ts`

**Interfaces:**
- Consumes: `CalculationHistory` entity
- Produces:
  - `POST /calculations` — save calculation record (doctor+)
  - `GET /calculations` — list user's own history, paginated

- [ ] **Step 1: Write service and controller**

Controller: `@Controller('calculations')`
Service: `create(userId, formulaId, tenantId, inputs, outputs)` and `findByUser(userId, page, pageSize)`

- [ ] **Step 2: Test**

```bash
curl -X POST http://localhost:3000/api/v1/calculations -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" -d '{"formula_id":"...","input_data_json":{"age":45},"output_data_json":{"ccr":{"value":77}}}'
curl http://localhost:3000/api/v1/calculations -H "Authorization: Bearer $TOKEN"
# Should show history
```

---

## Phase 6: Admin Frontend

### Task 18: Admin Auth Integration

**Files:**
- Create: `packages/admin/src/api/request.ts`
- Create: `packages/admin/src/api/auth.ts`
- Create: `packages/admin/src/stores/auth.ts`
- Create: `packages/admin/src/router/guards.ts`
- Modify: `packages/admin/src/views/Login.vue`
- Modify: `packages/admin/src/views/Dashboard.vue`
- Modify: `packages/admin/src/router/index.ts`

**Interfaces:**
- Consumes: Login API (Task 11)
- Produces: Working login flow with token persistence in localStorage. Axios interceptor attaching Bearer token. Router guard redirecting to /login when unauthenticated. Dashboard with real user info and logout.

- [ ] **Step 1: Write api/request.ts** — Axios instance with baseURL `/api/v1`, response interceptor handling `{code, message, data}`, request interceptor attaching token from localStorage

- [ ] **Step 2: Write stores/auth.ts** — Pinia store: `login(username, password)`, `logout()`, `fetchProfile()`, `token` getter

- [ ] **Step 3: Write router/guards.ts** — `beforeEach` check token existence, redirect to /login if missing

- [ ] **Step 4: Update Login.vue** — connect form to auth store, show error messages, redirect to / on success

- [ ] **Step 5: Update Dashboard.vue** — show user.real_name in header, implement logout

- [ ] **Step 6: Test login flow in browser** — visit http://localhost:5173, should redirect to /login, login with admin/admin123, should see dashboard

---

### Task 19: Admin Category Pages

**Files:**
- Create: `packages/admin/src/api/category.ts`
- Create: `packages/admin/src/views/category/CategoryList.vue`
- Modify: `packages/admin/src/router/index.ts`

**Interfaces:**
- Consumes: Category API (Task 13)
- Produces: Category list page with table, create/edit dialog, delete with confirmation.

- [ ] **Step 1: Write api/category.ts** — `getCategories()`, `createCategory(data)`, `updateCategory(id, data)`, `deleteCategory(id)`

- [ ] **Step 2: Write CategoryList.vue** — Element Plus table with columns: 名称, 图标, 排序, 状态, 操作(编辑/删除). Dialog for create/edit with form (name, icon, sort_no, status). Pagination handled by API.

- [ ] **Step 3: Add route** — `/categories` → CategoryList

- [ ] **Step 4: Test** — login to admin, navigate to 分类管理, create "评估量表", verify it appears in table, edit and delete

---

### Task 20: Admin Formula List & Editor

**Files:**
- Create: `packages/admin/src/api/formula.ts`
- Create: `packages/admin/src/views/formula/FormulaList.vue`
- Create: `packages/admin/src/views/formula/FormulaEditor.vue`
- Modify: `packages/admin/src/router/index.ts`

**Interfaces:**
- Consumes: Formula API (Task 14-16), Category API
- Produces: Formula list with filters (category dropdown, status tabs). Formula editor page with tabs: 基本信息, 输入定义(dynamic form builder for inputs array), 输出定义(dynamic form for outputs array), 公式表达式(textarea for expression + simple condition config). Save draft / Submit review / Publish buttons with state machine.

- [ ] **Step 1: Write api/formula.ts** — `getFormulas(params)`, `getFormula(id)`, `createFormula(data)`, `updateFormula(id, data)`, `deleteFormula(id)`, `saveVersion(id, data)`, `submitReview(id)`, `publish(id)`, `offline(id)`, `getVersions(id)`

- [ ] **Step 2: Write FormulaList.vue** — Table with columns: 名称, 分类, 状态(Tag), 更新时间, 操作. Category filter via el-select. Status tabs: 全部/草稿/待审核/已发布/已下线. Click row or edit button → navigate to editor.

- [ ] **Step 3: Write FormulaEditor.vue** — Multi-tab form:
  - Tab "基本信息": formula_name, category selector, description, reference_text, icon
  - Tab "输入定义": dynamic list of input fields. Each input has key, label, type(number/enum/boolean/string) selector, unit, required toggle, range (min/max if number), options editor (if enum)
  - Tab "公式表达式": textarea for formula expression (MVP: single expression mode). Plus condition configuration (if field == value → alternative expression)
  - Tab "输出定义": dynamic list of output fields. Each has key, label, type, unit, range table (min, max, label, color), interpretation text
  - Footer: [保存草稿] [提交审核] [发布(admin only)] [下线]
  - State machine: disable buttons based on current status

- [ ] **Step 4: Test** — create formula "eGFR", add inputs (age, gender, weight, creatinine), set expression `(140 - $age) * $weight / ($creatinine * 72)`, add output "ccr" with ranges, save draft, submit review, publish

---

### Task 21: Admin User & Audit Pages

**Files:**
- Create: `packages/admin/src/api/user.ts`
- Create: `packages/admin/src/api/audit.ts`
- Create: `packages/admin/src/views/user/UserList.vue`
- Create: `packages/admin/src/views/audit/AuditLog.vue`
- Modify: `packages/admin/src/router/index.ts`

**Interfaces:**
- Consumes: User API (Task 10), Audit API (to be created in Phase 8 as simple GET endpoint)
- Produces: User list with create dialog (username, password, real_name, user_type dropdown). Audit log table with filters (operation_type, target_type, date range).

- [ ] **Step 1: Write UserList.vue** — Table with user info, create dialog with user_type selector showing Chinese labels

- [ ] **Step 2: Write AuditLog.vue** — Table showing recent operations, filters by type and date. Read-only view.

- [ ] **Step 3: Add routes** — `/users` → UserList, `/audit` → AuditLog

---

## Phase 7: H5 Frontend

### Task 22: H5 Home & Category Browse

**Files:**
- Create: `packages/h5/src/api/index.ts`
- Create: `packages/h5/src/api/category.ts`
- Create: `packages/h5/src/api/formula.ts`
- Create: `packages/h5/src/api/history.ts`
- Create: `packages/h5/src/stores/app.ts`
- Modify: `packages/h5/src/views/Home.vue`
- Create: `packages/h5/src/views/Category.vue`

**Interfaces:**
- Consumes: Category API (Task 13), Formula published API (Task 14)
- Produces: Home page showing search bar + category list (van-grid with icons). Category page showing formula cards for that category.

- [ ] **Step 1: Write api/index.ts** — Axios instance with baseURL `/api/v1`, same pattern as admin

- [ ] **Step 2: Write api/category.ts** — `getCategories()` (no auth needed, mark as public in backend)

- [ ] **Step 3: Write api/formula.ts** — `getPublishedFormulas(categoryId?)`, `getPublishedFormula(id)`

- [ ] **Step 4: Update Home.vue** — Load categories from API. Render as `van-grid` with icon and name. Search bar filters locally. Click → navigate to /category/:id

- [ ] **Step 5: Write Category.vue** — Load formulas for category_id. Render as cards with `van-card`: thumbnail, title, description, tag showing category. Click → navigate to /formula/:id

- [ ] **Step 6: Test** — visit http://localhost:5174, should see categories loaded from API, click category → see formula cards

---

### Task 23: H5 Formula Calculation Page

**Files:**
- Create: `packages/h5/src/views/Formula.vue`
- Create: `packages/h5/src/utils/formula-runner.ts`

**Interfaces:**
- Consumes: Formula published API (Task 14), FormulaEngineService compile output (Task 15)
- Produces: Formula detail page with dynamic input form, calculate button, results display with color-coded ranges.

- [ ] **Step 1: Write utils/formula-runner.ts**

```typescript
import { IFormulaConfig, IFormulaInput, IFormulaOutput } from '@medical-compute/shared';

export function evaluateFormula(config: IFormulaConfig, inputs: Record<string, unknown>): Record<string, { value: number; label: string; unit?: string; rangeLabel?: string; rangeColor?: string }> {
  // MVP: Replace placeholder variables in expression with actual values
  const scope: Record<string, number> = {};
  for (const input of config.inputs) {
    scope[`$${input.key}`] = Number(inputs[input.key]) || 0;
  }
  
  const results: Record<string, any> = {};
  for (const output of config.outputs) {
    const node = config.nodes.find(n => n.id === output.computedBy);
    if (!node || node.type !== 'operation') continue;
    
    // Simple expression evaluation
    const expr = (node.config.expression as string).replace(/\$(\w+)/g, (_, key) => String(scope[`$${key}`] ?? 0));
    // Check for condition modifier
    const condNode = config.nodes.find(n => n.type === 'condition' && n.connections.some(c => c.fromNode === node.id));
    let value: number;
    if (condNode) {
      const condInput = condNode.connections.find(c => c.fromInput);
      const condVal = condInput?.fromInput ? inputs[condInput.fromInput] : null;
      const conditionMet = condVal === (condNode.config.condition as string).split('==')[1]?.trim().replace(/'/g, '')?.replace(/"/g, '');
      if (conditionMet) {
        value = Number(eval(expr)) * Number(condNode.config.trueExpr?.toString().split('*')[1]) || 0;
      } else {
        value = Number(eval(expr));
      }
    } else {
      value = Number(eval(expr)) || 0;
    }
    const range = output.ranges?.find(r => {
      const minOk = r.min === undefined || value >= r.min;
      const maxOk = r.max === undefined || value <= r.max;
      return minOk && maxOk;
    });
    results[output.key] = { value, label: output.label, unit: output.unit, rangeLabel: range?.label, rangeColor: range?.color };
  }
  return results;
}
```

Note: For MVP, use `Function` constructor instead of `eval`: `new Function(...Object.keys(scope), \`return ${expr}\`)(...Object.values(scope))`

- [ ] **Step 2: Write Formula.vue**

Dynamic form rendering based on `config.inputs`:
- `type: 'number'` → `van-field` with type="digit"
- `type: 'enum'` → `van-field` with `van-action-sheet` or `van-picker` for options
- `type: 'boolean'` → `van-switch` or `van-radio`
- Unit switching if `unitOptions` present → `van-action-sheet` to select unit, multiply value by factor

Results area: for each output, show `van-cell-group` with value card. Color background based on range.color. Show interpretation text below.

`van-button` type="primary" block for calculate. Call `formula-runner.ts`, display results, save to history via API.

- [ ] **Step 3: Test** — navigate to a published formula, fill in inputs, tap calculate, verify results show with correct colors and labels

---

### Task 24: H5 History Page

**Files:**
- Create: `packages/h5/src/views/History.vue`
- Create: `packages/h5/src/api/history.ts`

**Interfaces:**
- Consumes: Calculation history API (Task 17)
- Produces: History list with `van-cell` showing formula name, inputs summary, result preview, timestamp. Click → navigate to formula detail with pre-filled inputs.

- [ ] **Step 1: Write api/history.ts** — `getHistory()`, `saveCalculation(data)` (called from Formula.vue after calculation)

- [ ] **Step 2: Write History.vue** — `van-list` with `van-cell` items, pull-to-refresh, infinite scroll load more. Group by date.

- [ ] **Step 3: Test** — calculate a formula, go to history tab, verify record appears

---

### Task 25: H5 Auth (Login for History)

**Files:**
- Create: `packages/h5/src/views/Login.vue`
- Create: `packages/h5/src/stores/auth.ts`
- Create: `packages/h5/src/api/auth.ts`
- Modify: `packages/h5/src/router/index.ts`

**Interfaces:**
- Consumes: Auth API (Task 11)
- Produces: Login page for doctor/nurse. Token stored. History page requires auth. Formula browsing and calculation are public (no login needed for calculation).

- [ ] **Step 1: Write api/auth.ts** — `login(username, password)`, `getProfile()`

- [ ] **Step 2: Write stores/auth.ts** — Pinia store for H5 auth

- [ ] **Step 3: Write Login.vue** — Simple mobile login form with van-field + van-button

- [ ] **Step 4: Update router** — History route requires auth guard (redirect to /login if no token). Add tab bar at bottom: 首页, 历史, 我的(登录/个人信息)

---

## Phase 8: Audit & Compliance

### Task 26: Audit Interceptor & Service

**Files:**
- Create: `packages/server/src/audit/audit.module.ts`
- Create: `packages/server/src/audit/audit.service.ts`
- Create: `packages/server/src/audit/audit.controller.ts`
- Create: `packages/server/src/audit/audit.interceptor.ts`
- Modify: `packages/server/src/app.module.ts`

**Interfaces:**
- Consumes: Audit entities (Task 8)
- Produces: `AuditInterceptor` logs every non-GET request to `audit_operation_log`. `AuditController` provides `GET /audit/operations` (paginated, filterable) for admin audit log page.

- [ ] **Step 1: Write audit.service.ts**

```typescript
@Injectable()
export class AuditService {
  constructor(@InjectRepository(AuditOperationLog) private logRepo: Repository<AuditOperationLog>) {}

  async log(data: Partial<AuditOperationLog>) {
    return this.logRepo.save(this.logRepo.create(data));
  }

  async findAll(query: { page, pageSize, operation_type?, target_type?, user_id?, startDate?, endDate? }) {
    const qb = this.logRepo.createQueryBuilder('log').orderBy('log.create_time', 'DESC');
    if (query.operation_type) qb.andWhere('log.operation_type = :op', { op: query.operation_type });
    if (query.target_type) qb.andWhere('log.target_type = :tt', { tt: query.target_type });
    // ... more filters
    const [items, total] = await qb.skip((query.page - 1) * query.pageSize).take(query.pageSize).getManyAndCount();
    return { items, total };
  }
}
```

- [ ] **Step 2: Write audit.interceptor.ts**

NestJS interceptor that captures request metadata (method, URL, body, IP, user-agent), calls `AuditService.log()` after handler completes. Records execution time. On error, logs error_message and result_status=1.

- [ ] **Step 3: Write audit.controller.ts**

```typescript
@Controller('audit')
@Roles('super_admin', 'auditor')
export class AuditController {
  @Get('operations')
  findAll(@Query() query) { return this.auditService.findAll(query); }
}
```

- [ ] **Step 4: Register interceptor globally** — Use `APP_INTERCEPTOR` provider in app.module.ts

- [ ] **Step 5: Test** — make a request, verify log entry in DB

```bash
curl -X POST http://localhost:3000/api/v1/categories ... -H "Authorization: Bearer $TOKEN"
docker compose exec postgres psql -U postgres -d medical_formula -c "SELECT * FROM audit.audit_operation_log;"
```

---

### Task 27: Final Integration & Verification

**Files:**
- Modify: `packages/server/package.json` (add test scripts)
- Create: `packages/server/test/app.e2e-spec.ts`

**No new features** — verify the full MVP flow end-to-end per the spec's verification plan section.

- [ ] **Step 1: Seed test data** — Create categories (评估量表, 常用公式, 儿科专用), 2 published formulas with valid configs, 1 test doctor user

- [ ] **Step 2: H5 flow test** — Browse home → see categories → tap "常用公式" → see formula cards → tap "eGFR" → fill inputs → calculate → verify result → check history

- [ ] **Step 3: Admin flow test** — Login → Dashboard → create category → create formula → add inputs/outputs/expression → save draft → submit review → publish → verify appears on H5

- [ ] **Step 4: Permission test** — Login as content_editor → verify cannot publish → Login as doctor → verify cannot access admin pages

- [ ] **Step 5: Audit test** — Verify all admin operations appear in audit log

- [ ] **Step 6: Run all tests**

```bash
cd packages/server && npx jest --passWithNoTests
# Should pass formula engine tests
```

---

## Summary

| Phase | Tasks | Deliverable |
|-------|-------|-------------|
| 1: Scaffolding | 1-5 | Monorepo + 3 apps running |
| 2: Database | 6-9 | PostgreSQL + TypeORM + entities |
| 3: Auth | 10-12 | JWT login + RBAC + seed data |
| 4: Category | 13 | Category CRUD API |
| 5: Formula | 14-17 | Formula CRUD + engine + versions + history |
| 6: Admin UI | 18-21 | Admin SPA with all pages |
| 7: H5 UI | 22-25 | H5 with browse + calculate + history |
| 8: Audit | 26-27 | Audit logging + final verification |

**Total: 27 tasks.** Each task produces an independently testable increment.
