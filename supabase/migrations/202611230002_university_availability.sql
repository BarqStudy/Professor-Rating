begin;

update public.miyar_universities
set enabled = (name = 'جامعة نجران')
where enabled is distinct from (name = 'جامعة نجران');

create function public.miyar_set_university_availability(p_all boolean) returns jsonb
language plpgsql security invoker set search_path = public as $$
begin
  if p_all is null then raise exception 'INVALID_UNIVERSITY'; end if;
  lock table miyar_universities in share row exclusive mode;
  if not p_all and not exists (select 1 from miyar_universities where name = 'جامعة نجران') then
    raise exception 'UNIVERSITY_NOT_FOUND';
  end if;
  update miyar_universities
  set enabled = (p_all or name = 'جامعة نجران')
  where enabled is distinct from (p_all or name = 'جامعة نجران');
  return jsonb_build_object('ok', true);
end;
$$;

revoke execute on function public.miyar_set_university_availability(boolean) from public, anon, authenticated;
grant execute on function public.miyar_set_university_availability(boolean) to service_role;

commit;
