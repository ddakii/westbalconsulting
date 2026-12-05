-- Supabase REST requires SQL grants in addition to RLS policies.
grant usage on schema public to authenticated, anon;

grant select on public.profiles, public.applications, public.application_status_history,
  public.uploaded_documents, public.conversations, public.messages, public.tasks,
  public.notifications, public.email_logs, public.faqs, public.services,
  public.company_settings, public.audit_logs to authenticated;

grant insert (client_id, visa_category, purpose) on public.applications to authenticated;
grant update (status, assigned_to, updated_at) on public.applications to authenticated;
grant insert (application_id, client_id, storage_path, original_name, mime_type, size_bytes)
  on public.uploaded_documents to authenticated;
grant update (review_status, reviewed_by, review_note) on public.uploaded_documents to authenticated;
grant insert on public.application_status_history to authenticated;
grant insert on public.conversations to authenticated;
grant insert on public.messages to authenticated;
grant insert, update (read_at) on public.notifications to authenticated;
grant insert, update on public.tasks to authenticated;
grant insert on public.email_logs to authenticated;
grant insert on public.audit_logs to authenticated;
grant update on public.profiles to authenticated;
grant insert, update, delete on public.faqs, public.services, public.company_settings to authenticated;

-- The public site can read only rows permitted by the corresponding RLS policies.
grant select on public.faqs, public.services, public.company_settings to anon;
