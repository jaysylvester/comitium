\set ON_ERROR_STOP on
\pset tuples_only on
\pset format unaligned
\pset fieldsep '|'

SELECT format(
  'SELECT %L, count(*) FROM %I.%I;',
  schemaname || '.' || tablename,
  schemaname,
  tablename
)
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename
\gexec

SELECT format(
  'SELECT %L, last_value, is_called FROM %I.%I;',
  schemaname || '.' || sequencename,
  schemaname,
  sequencename
)
FROM pg_sequences
WHERE schemaname = 'public'
ORDER BY sequencename
\gexec

SELECT 'join.users_groups', count(*)
FROM users
JOIN user_groups ON user_groups.id = users.group_id;

SELECT 'join.topics_discussions', count(*)
FROM topics
JOIN discussions ON discussions.id = topics.discussion_id;

SELECT 'join.posts_topics_users', count(*)
FROM posts
JOIN topics ON topics.id = posts.topic_id
JOIN users ON users.id = posts.user_id;

SELECT 'join.permissions_discussions_groups', count(*)
FROM discussion_permissions
JOIN discussions ON discussions.id = discussion_permissions.discussion_id
JOIN user_groups ON user_groups.id = discussion_permissions.group_id;

SELECT 'join.subscriptions_topics_users', count(*)
FROM topic_subscriptions
JOIN topics ON topics.id = topic_subscriptions.topic_id
JOIN users ON users.id = topic_subscriptions.user_id;

SELECT 'join.invitations_topics_users', count(*)
FROM topic_invitations
JOIN topics ON topics.id = topic_invitations.topic_id
JOIN users ON users.id = topic_invitations.user_id;

SELECT 'join.activation_users_groups', count(*)
FROM user_activation
JOIN users ON users.id = user_activation.user_id
JOIN user_groups ON user_groups.id = user_activation.destination_group_id;

SELECT 'join.password_reset_users', count(*)
FROM password_reset
JOIN users ON users.id = password_reset.user_id;

SELECT 'join.post_history_posts_users', count(*)
FROM post_history
JOIN posts ON posts.id = post_history.post_id
JOIN users ON users.id = post_history.editor_id;

SELECT 'join.post_reports_posts_users', count(*)
FROM post_reports
JOIN posts ON posts.id = post_reports.post_id
JOIN users ON users.id = post_reports.reported_by_id;

SELECT
  'schema.column.' || table_name || '.' || column_name,
  concat_ws(',', data_type, udt_name, is_nullable, column_default)
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position;

SELECT
  'schema.constraint.' || conrelid::regclass::text || '.' || conname,
  pg_get_constraintdef(oid)
FROM pg_constraint
WHERE connamespace = 'public'::regnamespace
ORDER BY conrelid::regclass::text, conname;

SELECT
  'schema.index.' || tablename || '.' || indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

SELECT 'schema.extension.' || extname, extversion
FROM pg_extension
ORDER BY extname;
