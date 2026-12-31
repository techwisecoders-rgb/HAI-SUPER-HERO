-- 0030_exact_chat_order.sql
-- Sets created_at timestamps so /message displays strictly from TOP to BOTTOM:
--   1. CHAT GPT
--   2. GEMINI
--   3. CLAUDE
--   4. REPLIT
--   5. SARVAM AI
--   6. CO PILOT
--   7. PERPLEXITY AI
--   8. DEEP SEEK
--   9. GROK AI
--  10. META AI
--  11. MISTRAL
--  12. NVIDIA
--  13. IBM's GRANITE
-- Existing message text and avatars are NOT deleted or modified.

update public.ai_chat_messages set created_at = '2027-01-01 00:00:01+00'
where lower(replace(name, ' ', '')) like '%chatgpt%';

update public.ai_chat_messages set created_at = '2027-01-01 00:00:02+00'
where lower(name) like '%gemini%';

update public.ai_chat_messages set created_at = '2027-01-01 00:00:03+00'
where lower(name) like '%claude%';

update public.ai_chat_messages set created_at = '2027-01-01 00:00:04+00'
where lower(name) like '%replit%';

update public.ai_chat_messages set created_at = '2027-01-01 00:00:05+00'
where lower(name) like '%sarvam%';

update public.ai_chat_messages set created_at = '2027-01-01 00:00:06+00'
where lower(replace(name, ' ', '')) like '%copilot%';

update public.ai_chat_messages set created_at = '2027-01-01 00:00:07+00'
where lower(name) like '%perplexity%';

update public.ai_chat_messages set created_at = '2027-01-01 00:00:08+00'
where lower(replace(name, ' ', '')) like '%deepseek%';

update public.ai_chat_messages set created_at = '2027-01-01 00:00:09+00'
where lower(name) like '%grok%';

update public.ai_chat_messages set created_at = '2027-01-01 00:00:10+00'
where lower(name) like '%meta%';

update public.ai_chat_messages set created_at = '2027-01-01 00:00:11+00'
where lower(name) like '%mistral%';

update public.ai_chat_messages set created_at = '2027-01-01 00:00:12+00'
where lower(name) like '%nvidia%';

update public.ai_chat_messages set created_at = '2027-01-01 00:00:13+00'
where lower(name) like '%granite%' or lower(name) like '%ibm%';
