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
