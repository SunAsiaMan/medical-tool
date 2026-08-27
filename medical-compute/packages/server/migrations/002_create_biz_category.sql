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
