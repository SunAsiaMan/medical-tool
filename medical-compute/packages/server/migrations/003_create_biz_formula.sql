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
