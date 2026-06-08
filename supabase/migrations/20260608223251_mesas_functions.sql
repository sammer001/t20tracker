-- 6-char code, ambiguous chars (I,O,0,1) excluded
create or replace function public.gen_invite_code()
returns text language plpgsql as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i int;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, floor(random()*length(alphabet))::int + 1, 1);
    end loop;
    exit when not exists (select 1 from public.mesas where invite_code = code);
  end loop;
  return code;
end;
$$;

create or replace function public.create_mesa(name text)
returns public.mesas language plpgsql security definer
set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_mesa public.mesas;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  insert into public.mesas (name, mestre_id, invite_code)
  values (name, v_uid, public.gen_invite_code())
  returning * into v_mesa;
  insert into public.mesa_members (mesa_id, user_id, role)
  values (v_mesa.id, v_uid, 'mestre');
  return v_mesa;
end;
$$;

create or replace function public.join_mesa(code text, character_id text)
returns public.mesa_members language plpgsql security definer
set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_mesa public.mesas;
  v_member public.mesa_members;
  v_owner text;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  select * into v_mesa from public.mesas where invite_code = code;
  if v_mesa.id is null then raise exception 'invalid_code'; end if;
  if v_mesa.status <> 'active' then raise exception 'mesa_archived'; end if;

  -- character must exist and belong to caller (characters.user_id is text)
  select user_id into v_owner from public.characters where id = character_id;
  if v_owner is null then raise exception 'character_not_found'; end if;
  if v_owner <> v_uid::text then raise exception 'character_not_owned'; end if;

  -- idempotent: already a member -> return existing membership
  select * into v_member from public.mesa_members
    where mesa_id = v_mesa.id and user_id = v_uid;
  if v_member.id is not null then
    return v_member;
  end if;

  insert into public.mesa_members (mesa_id, user_id, role, character_id)
  values (v_mesa.id, v_uid, 'jogador', character_id)
  returning * into v_member;
  return v_member;
end;
$$;

create or replace function public.get_mesa_roster(_mesa_id uuid)
returns table (
  user_id uuid, display_name text, role text,
  character_id text, character_name text, class_name text, level int
)
language plpgsql security definer stable
set search_path = public as $$
begin
  if not public.is_mesa_member(_mesa_id) then
    raise exception 'not_a_member';
  end if;

  return query
  select
    mm.user_id,
    coalesce(p.display_name, 'Jogador')        as display_name,
    mm.role,
    mm.character_id,
    c.name                                     as character_name,
    cl.name                                    as class_name,
    c.level
  from public.mesa_members mm
  left join public.profiles p   on p.user_id = mm.user_id
  left join public.characters c on c.id = mm.character_id
  left join lateral (
    select cls.name
    from public.character_classes cc
    join public.classes cls on cls.id = cc.class_id
    where cc.character_id = c.id
    order by cc.class_level desc
    limit 1
  ) cl on true
  where mm.mesa_id = _mesa_id
  order by (mm.role = 'mestre') desc, mm.joined_at;
end;
$$;
