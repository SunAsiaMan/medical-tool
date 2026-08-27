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
