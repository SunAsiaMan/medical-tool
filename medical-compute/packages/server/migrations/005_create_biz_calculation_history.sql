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
