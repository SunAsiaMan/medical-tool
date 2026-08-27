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
