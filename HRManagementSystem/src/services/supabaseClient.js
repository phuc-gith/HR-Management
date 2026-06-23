import { createClient } from '@supabase/supabase-js';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1Z2JoaXBvbHJud2JxcG1yam5iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE1ODA2ODQsImV4cCI6MjA5NzE1NjY4NH0.cZU4Ivn1BVkR6kLbnLnm0XzFkcCxQzKJ8su_hY6PCnU';
const supabaseUrl = 'https://tugbhipolrnwbqpmrjnb.supabase.co';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
