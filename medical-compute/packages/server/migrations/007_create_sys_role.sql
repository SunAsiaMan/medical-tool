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
