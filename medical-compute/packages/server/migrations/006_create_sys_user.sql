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
